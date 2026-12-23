# Cameras and Image Sensors

Use [Cameras](https://digikeysearch.tscircuit.com/cameras/list) for camera modules
and boards. Use [Image Sensors](https://digikeysearch.tscircuit.com/image_sensors/list)
for individual imagers, including CMOS and CCD arrays. The home page category
filter also recognizes camera boards, camera modules, CMOS and CCD.

The HTML pages, `.json` routes and `?json=true` requests accept the same filters.
The two response keys are `cameras` and `image_sensors`.

- `/cameras/list.json?stock_min=5` returns cameras with at least five units available.
- `/image_sensors/list.json?sensor_type=CMOS` selects known CMOS sensors.
- Use `array_type` (Area or Linear), `resolution` (such as 1280x800), `shutter`
  (Global or Rolling) and `package` to narrow the results. Missing specifications
  are blank on the page and null in JSON.

Each request uses one supplier page for `camera module` or `image sensor`.
The service classifies in-stock parts before caching the results. Filters apply
to that page and `meta.total` counts matches on it. Use `offset=50` with the
default limit to check the next page. Stock and pricing follow the existing cache policy.

DigiKey can return both kinds of parts under Sensors, Transducers. The
classifier uses the camera function, lens mount and resolution fields, active
pixel array, and description. For example, the [FLIR Lepton 500-0771-01](https://oem.flir.com/products/lepton?model=500-0771-01)
is a camera module even when its description says thermal image sensor.
