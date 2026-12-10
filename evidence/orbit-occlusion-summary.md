# OrbitEngine feature benchmark (Release-1920x1080-only-occlusion)

Engine-only scenes at 1920x1080, VSync off, variable timestep. Cells are mean / p95 in milliseconds unless noted. The first row of each scenario is its baseline.

## Overall

| scenario | load | frames | frame | CPU update | CPU render | CPU UI | CPU post | GPU | draw calls | working set MB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| occlusion | 0 off/on | 300 | 3.55 / 5.13 | 0.24 / 1.19 | 2.79 / 4.09 | 0.04 / 0.06 | 0.05 / 0.08 | 0.51 / 0.61 | 2 | 153 |
| occlusion | 1 off/on | 300 | 2.92 / 4.73 | 0.19 / 0.93 | 2.28 / 3.89 | 0.03 / 0.06 | 0.04 / 0.08 | 0.43 / 0.59 | 2 | 156 |

## Scene lifecycle

`setup` is the scene's `OnEnter` (object construction and resource lookups; the first case also compiles `Basic3D`). `teardown` is clearing the scene's objects when the case ends. Both are single measurements.

| scenario | load | scene objects | setup ms | teardown ms |
|---|---:|---:|---:|---:|
| occlusion | 0 | 10002 | 5.37 | 2.02 |
| occlusion | 1 | 10002 | 3.69 | 1.89 |

## Occlusion and LOD

`occlusion`: 10,000 cubes behind a wall seen from ground level. `lod`: 1,000 spheres of 6,144 triangles.

| scenario | mode | rendered meshes | draw calls | CPU render | GPU |
|---|---|---:|---:|---:|---:|
| occlusion | off | 9090 | 2 | 2.79 / 4.09 | 0.51 / 0.61 |
| occlusion | on | 79 | 2 | 2.28 / 3.89 | 0.43 / 0.59 |

## Memory

Process-wide working set and private bytes, averaged over measured frames. Values include everything loaded by earlier cases, so compare neighbouring rows.

| scenario | load | working set MB | private MB |
|---|---:|---:|---:|
| occlusion | 0 | 153.0 | 152.4 |
| occlusion | 1 | 155.6 | 155.0 |

## Not covered

- Debug lines: `DebugRenderer` is flushed only while the editor overlay is visible, so it has no cost in a shipping run.
- Texture decoding, skinned animation, multi-camera views and scene transitions.
- Resolution dependence: run again with `--width=` / `--height=` (output file names carry the resolution).
