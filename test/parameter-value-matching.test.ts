import { describe, expect, it } from "vitest"
import { applyPostFilters } from "../src/normalize"
import type { NormalizedPart } from "../src/types"

const makePart = (
  mfr: string,
  parameters: Record<string, string>,
): NormalizedPart => ({
  digikey_product_number: `${mfr}-ND`,
  supplier_part_number: `${mfr}-ND`,
  mfr,
  manufacturer: "TestMaker",
  package: "0603 (1608 Metric)",
  description: mfr,
  detailed_description: "",
  stock: 100,
  price: 0.05,
  category: "Passives",
  subcategory: "Passives",
  product_url: "https://www.digikey.com/example",
  datasheet_url: "",
  photo_url: "",
  normally_stocking: true,
  discontinued: false,
  marketplace: false,
  parameters,
})

describe("matchesParameterValue", () => {
  it("distinguishes sub-millifarad capacitances without 1-unit scale floor collisions", () => {
    const cap10pF = makePart("CAP-10PF", { Capacitance: "10 pF" })
    const cap100nF = makePart("CAP-100NF", { Capacitance: "0.1 µF" })
    const cap470uF = makePart("CAP-470UF", { Capacitance: "470 µF" })

    const filtered = applyPostFilters([cap10pF, cap100nF, cap470uF], {
      capacitance: "10pF",
    })
    expect(filtered.map((part) => part.mfr)).toEqual(["CAP-10PF"])
  })

  it("supports uppercase K resistance queries and dual inch/mm header pitch strings", () => {
    const res10Ohm = makePart("RES-10R", { Resistance: "10 Ohms" })
    const res10kOhm = makePart("RES-10K", { Resistance: "10 kOhms" })

    expect(
      applyPostFilters([res10Ohm, res10kOhm], { resistance: "10K" }).map(
        (part) => part.mfr,
      ),
    ).toEqual(["RES-10K"])

    const header254 = makePart("HDR-254", { Pitch: '0.100" (2.54mm)' })
    const header127 = makePart("HDR-127", { Pitch: '0.050" (1.27mm)' })

    expect(
      applyPostFilters([header254, header127], { pitch: "2.54mm" }).map(
        (part) => part.mfr,
      ),
    ).toEqual(["HDR-254"])
  })
})
