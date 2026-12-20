import { describe, expect, it } from "vitest"
import { DigiKeyApiError, DigiKeyClient } from "../src/digikey-client"
import worker from "../src/index"
import { renderErrorPage } from "../src/render"
import {
  createSearchRequest,
  getSearchCacheKey,
  parseParametricFilters,
} from "../src/search-request"
import type { Env } from "../src/types"

describe("render, search-request, digikey-client, and worker guards", () => {
  it("escapes breadcrumb href attributes in rendered HTML", () => {
    const html = renderErrorPage(
      '/components/" onclick="alert(1)',
      404,
      "Not Found",
    )
    expect(html).not.toContain('" onclick="alert(1)"')
    expect(html).toContain("&quot;")
  })

  it("canonicalizes duplicate and unsorted parametric valueIds and manufacturerIds", async () => {
    const params = new URLSearchParams({
      param_52_3: "12k,10k,12k",
    })
    expect(parseParametricFilters(params)).toEqual([
      { categoryId: "52", parameterId: 3, valueIds: ["10k", "12k"] },
    ])

    const a = createSearchRequest(
      new URL(
        "https://example.test/api/search?q=resistor&manufacturer=2,1,2&param_52_3=12k,10k,12k",
      ),
    )
    const b = createSearchRequest(
      new URL(
        "https://example.test/api/search?q=resistor&manufacturer=1,2&param_52_3=10k,12k",
      ),
    )
    expect(a.manufacturerIds).toEqual(["1", "2"])
    expect(await getSearchCacheKey(a)).toBe(await getSearchCacheKey(b))
  })

  it("handles trailing slashes, null OAuth JSON, and malformed rate-limit headers in DigiKeyClient", async () => {
    const seenUrls: string[] = []
    const client = new DigiKeyClient(
      {
        DIGIKEY_CLIENT_ID: "id",
        DIGIKEY_CLIENT_SECRET: "secret",
        DIGIKEY_API_BASE_URL: "https://api.digikey.test///",
      } as Env,
      async (input) => {
        const url = typeof input === "string" ? input : input.toString()
        seenUrls.push(url)
        if (url.endsWith("/v1/oauth2/token")) {
          return new Response(
            JSON.stringify({ access_token: "tok", expires_in: "bad" }),
            { status: 200, headers: { "content-type": "application/json" } },
          )
        }
        return new Response(
          JSON.stringify({ Products: [], ProductsCount: 0 }),
          {
            status: 200,
            headers: {
              "content-type": "application/json",
              "x-ratelimit-remaining": "-5",
            },
          },
        )
      },
    )

    const req = createSearchRequest(
      new URL("https://example.test/api/search?q=resistor"),
    )
    const result = await client.keywordSearch(req)
    expect(seenUrls[0]).toBe("https://api.digikey.test/v1/oauth2/token")
    expect(result.rateLimitRemaining).toBeNull()

    const nullOAuthClient = new DigiKeyClient(
      {
        DIGIKEY_CLIENT_ID: "id",
        DIGIKEY_CLIENT_SECRET: "secret",
        DIGIKEY_API_BASE_URL: "https://api.digikey.test",
      } as Env,
      async () =>
        new Response("null", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
    )
    await expect(nullOAuthClient.keywordSearch(req)).rejects.toBeInstanceOf(
      DigiKeyApiError,
    )
  })

  it("handles non-numeric limit on /api/index/search without passing NaN to D1", async () => {
    let boundArgs: unknown[] = []
    const stubEnv = {
      DB: {
        prepare: () => ({
          bind: (...args: unknown[]) => {
            boundArgs = args
            return {
              all: async () => ({ results: [] }),
            }
          },
        }),
      },
    } as unknown as Env

    const response = await worker.fetch(
      new Request("https://example.test/api/index/search?q=resistor&limit=abc"),
      stubEnv,
      {
        waitUntil() {},
        passThroughOnException() {},
      } as unknown as ExecutionContext,
    )
    expect(response.status).toBe(200)
    expect(boundArgs[1]).toBe(10)
  })
})
