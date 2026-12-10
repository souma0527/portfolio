# OrbitEngine feature benchmark (Release-1920x1080-only-lod)

Engine-only scenes at 1920x1080, VSync off, variable timestep. Cells are mean / p95 in milliseconds unless noted. The first row of each scenario is its baseline.

## Overall

| scenario | load | frames | frame | CPU update | CPU render | CPU UI | CPU post | GPU | draw calls | working set MB |
|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| lod | 0 off/on | 300 | 3.81 / 4.52 | 0.20 / 0.51 | 0.30 / 0.51 | 0.02 / 0.04 | 0.04 / 0.08 | 3.58 / 4.18 | 2 | 129 |
| lod | 1 off/on | 300 | 1.16 / 1.99 | 0.19 / 0.62 | 0.29 / 0.55 | 0.02 / 0.04 | 0.04 / 0.07 | 0.86 / 1.20 | 3 | 129 |

## Scene lifecycle

`setup` is the scene's `OnEnter` (object construction and resource lookups; the first case also compiles `Basic3D`). `teardown` is clearing the scene's objects when the case ends. Both are single measurements.

| scenario | load | scene objects | setup ms | teardown ms |
|---|---:|---:|---:|---:|
| lod | 0 | 1000 | 40.84 | 0.10 |
| lod | 1 | 1000 | 0.38 | 0.22 |

## Occlusion and LOD

`occlusion`: 10,000 cubes behind a wall seen from ground level. `lod`: 1,000 spheres of 6,144 triangles.

| scenario | mode | rendered meshes | draw calls | CPU render | GPU |
|---|---|---:|---:|---:|---:|
| lod | off | 955 | 2 | 0.30 / 0.51 | 3.58 / 4.18 |
| lod | on | 955 | 3 | 0.29 / 0.55 | 0.86 / 1.20 |

## Memory

Process-wide working set and private bytes, averaged over measured frames. Values include everything loaded by earlier cases, so compare neighbouring rows.

| scenario | load | working set MB | private MB |
|---|---:|---:|---:|
| lod | 0 | 128.6 | 129.8 |
| lod | 1 | 129.3 | 130.4 |

## Not covered

- Debug lines: `DebugRenderer` is flushed only while the editor overlay is visible, so it has no cost in a shipping run.
- Texture decoding, skinned animation, multi-camera views and scene transitions.
- Resolution dependence: run again with `--width=` / `--height=` (output file names carry the resolution).
