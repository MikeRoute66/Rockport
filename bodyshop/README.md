# Bodyshop / Box modeling studio

A static automotive concept editor built around directly manipulating attached shaping boxes. Open `index.html`, or serve this folder with any static web server. No build, backend, API key, or package installation is required. Google Fonts is optional; system font fallbacks work offline.

## Shape a car

1. Choose **Place a shaping box**, then click a painted surface. The box aligns to the surface. Or start with **Wheel flare**, **Hood scoop**, or **Side skirt**.
2. **Move**: drag the cross-shaped center along the attachment's tangent plane. The orange round handle pushes or recesses the region.
3. **Resize**: drag square handles to change the footprint. The round center handle changes depth.
4. **Taper**: drag the corner to narrow or widen the outer face. The round outer handle controls the transition distance.
5. Choose the integration method:
   - **Blend** produces a smooth swell or recess in the original body.
   - **Extend** pulls a flatter section with a more defined shoulder.
   - **Add** generates a separate piece with a back face overlapping the body. It does not perform a boolean union.
6. **Mirror across the car** reflects an off-center box across the vehicle centerline. Centered boxes are not duplicated.
7. **Refine** reveals a 3-by-3 control lattice. Drag points along the attachment's outward direction. Changes are interpolated across its surface and combined with the selected integration method. Escape exits Refine or cancels placement.

Dimensions are available in a collapsed inspector. Up to 40 boxes can be stored in a project. Boxes remain editable; deleting one restores its contribution to the original mesh. Overlapping body deformations combine additively.

## Navigation and files

- Drag away from a handle to orbit. Scroll to zoom. Camera tools offer perspective, front, side, wireframe, and reset.
- Click a box cage or its sidebar entry to select it. Added geometry can also be clicked to select its box.
- Undo/redo covers geometry, creation/deletion, paint, and imports. Shortcuts: Ctrl/Cmd+Z and Ctrl/Cmd+Shift+Z outside text controls.
- Focus the viewport and use arrow keys to orbit; + / - zoom. Delete/Backspace deletes the selected box when the viewport has focus. Numeric controls also work by keyboard.
- **Save project** stores one v2 project in this browser. **Download project** and **Open project** round-trip editable JSON. v1 local saves are left untouched and are not imported as box projects.
- **Export model** downloads the deformed mesh and attachments as an OBJ in meters. Attached pieces have named groups. Paint is a viewport preview, not embedded in the OBJ.

## GitHub Pages

Commit this folder to a GitHub repository. In **Settings > Pages**, choose **Deploy from a branch**, then the branch and **/(root)**. The editor is served at `https://<owner>.github.io/<repository>/bodyshop/`. All assets use relative paths, so repository subpaths work. Publishing this folder as its own repository also works at that repository's root URL.

## Scope

This is a visual concept modeler. Moving a box uses its local tangent plane rather than automatically wrapping it onto a different body panel. Blend/Extend affect the body mesh, not windows, wheels, or separately added parts. Refinement is a normal-displacement lattice, not unrestricted vertex translation. Extreme or overlapping edits can intersect geometry. The base model is not a watertight manufacturing solid; no fabrication tolerance or boolean-union guarantee is provided.

## Browser checks

With Python, Playwright, and a Chromium browser installed, run `python bodyshop/tests/smoke.py` from the repository root. The test uses installed Edge on Windows; elsewhere it uses Playwright's Chromium. Set `BODYSHOP_BROWSER` to override the browser executable. It serves the app under a repository subpath, tests actual pointer drags at device pixel ratio 2, checks project and OBJ downloads, and captures desktop/mobile screenshots in a temporary directory.
