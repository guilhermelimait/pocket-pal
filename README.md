# Pocket Pal

Create an original 3D cartoon character with the built-in editor. Everything runs in a modern WebGL browser. No account, API key, npm install or backend required.

**[Open Pocket Pal](https://guilhermelimait.github.io/pocket-pal/)**

## Create a character

Start with Male, Female or Custom and add an optional name. These starting presets change the hairstyle, outfit and proportions. All options stay available. Use **Next** and **Back** for guided editing, or jump between the nine categories using the icons. The preview shows your actual choices. The menu illustrations are samples rendered with Pocket Pal.

For skirts and dresses, select **Outfit**, choose Skirt or Dress and pick Pleated, Smooth or Flared. The hem has extra room in seated and active poses. Dress uses the top color and its own sleeve style.

## Make a scene

1. Choose a preset or **Shuffle**. In **Face**, choose an expression and fine-tune the smile. Loving, Wink, Joyful, Sleepy and Starry keep their eye shapes as you adjust the smile. Preview blush, freckles or bare cheeks. In **Brows**, choose a shape, color, height and thickness. In **Eyes**, select glasses to reveal frame colors. Crystal and Shades also have a separate lens color.
2. Dress your pal in **Outfit**. Choose a top, bottom, shoes and a pattern or emblem. Try a polo, sports jersey or raglan with contrast sleeves. Shirt designs include a curved heart, astronaut helmet, checkerboard, bolt and original LIKE and FANS lettering. Dress uses the top color. Use **Extras** for bags, props, scarves, jewelry, gloves and headwear. Select an item to see its colors. Each style remembers its own colors when you switch, including the strap and case of the watch.
3. Choose a pose or animation under **Motion**. Walk, Run and Sneak move in place. Pause to freeze a frame. Stand holds a neutral pose. Reduced-motion preferences start the preview paused.
4. Choose **Add pal** to make a pair. Switch between the two characters to edit them separately. **Keep this pal** removes the other character from the scene. Save the pair first if you want to keep both.
5. In **Studio**, adjust the camera tilt, light, shadows and background. Drag to turn the scene and zoom to frame it. PNG uses a transparent background by default. Movies use a solid backdrop. GIF and video render four seconds of motion even when the preview is paused.

## Printing a figurine

Open **Export → Print a figurine**, select 50, 75 or 100 mm total height, and optionally enter a short base inscription. The selected character exports standing upright, with a circular base. The other pal and the camera settings are ignored.

- **STL** combines the character into a single printable volume in millimeters.
- **3MF** groups the design into up to four color regions based on skin, hair, top and pants. Other colors use the nearest palette entry. In Bambu Studio check each part and assign the matching AMS filament manually. This is a geometry file without printer profiles or toolpaths.
- **High** is the default. **Fine** uses a denser grid for close-ups and larger figurines. It needs more memory and produces larger files. Use **Quick** on smaller devices. All settings smooth the surface, restore the face curvature and keep the bottom of the base flat. Multi-color parts share their boundary triangles.
- Export again from your design to use these improvements. Previously downloaded files stay unchanged. Detached details are removed. Check glasses, fingers, accessories and lettering in the sliced preview. Start with 100 mm for small features. Try shorter names if letters merge. Check overhangs and supports before printing.

## Seven looks

<a href="gallery/pal-01.json"><img src="gallery/pal-01.webp" width="13%" alt="Yellow sweater and navy pants"></a>
<a href="gallery/pal-02.json"><img src="gallery/pal-02.webp" width="13%" alt="Charcoal sweater and sand pants"></a>
<a href="gallery/pal-03.json"><img src="gallery/pal-03.webp" width="13%" alt="Cream sweater and blue jeans"></a>
<a href="gallery/pal-04.json"><img src="gallery/pal-04.webp" width="13%" alt="Blue sweater and black pants"></a>
<a href="gallery/pal-05.json"><img src="gallery/pal-05.webp" width="13%" alt="Orange sweater and green pants"></a>
<a href="gallery/pal-06.json"><img src="gallery/pal-06.webp" width="13%" alt="Teal sweater and brown pants"></a>
<a href="gallery/pal-07.json"><img src="gallery/pal-07.webp" width="13%" alt="Pink sweater and plum pants"></a>

Each portrait uses a different skin tone from the preset palette. Select a portrait to open its JSON file, download the raw file, then choose **Open design** in Pocket Pal. Under **Outfit**, choose the sweater and pants colors separately. Older designs open with navy pants.

## Try it locally

Extract the ZIP. Open a terminal in the folder containing index.html and run the following command with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1
```

Open [localhost:8000](http://127.0.0.1:8000/). On macOS or Linux you may need python3. Use a local web server because browsers restrict JavaScript modules opened directly from disk. Press Ctrl+C to stop.

## Publish on GitHub Pages

1. Create an empty repository such as pocket-pal.
2. Upload the extracted contents so index.html and the vendor folder sit at the repository root. Commit to main. Keep the vendor folder intact.
3. In Settings → Pages, select Deploy from a branch, main and / (root). Save.
4. Once deployment finishes, open the URL shown in Pages. For a standard project it looks like https://YOUR-USERNAME.github.io/pocket-pal/.

For an existing repository that already serves Pages from its root, place this entire folder in the published directory and append /pocket-pal/ to the site URL.

## Editor

- Choose a swatch or open the rainbow color picker for a custom shade.
- Drag or use left/right arrows on the focused canvas to turn. Scroll or use the zoom buttons to frame a shot. Spin rotates automatically.
- Save PNG exports the current angle and zoom on a 1600 × 1600 canvas. Save design stores one or two editable characters and their motions in JSON. The editor also opens version 1, 3 and 4 designs. Open design restores those parameters. Camera position is separate. Save before closing the tab.

## Privacy and limitations

The editor runs locally in the browser. Names and selected options are included in exported design files. The hosting service receives ordinary resource requests.

Large hair, hats, accessories and moving limbs can intersect in some combinations. The editor uses articulated rigid shapes. It does not simulate fabric or collisions. Movie encoding and 3MF compression depend on browser support and can take time on mobile devices.

## Design and credits

The character shapes, wardrobe, gallery presets and motion routines were built for Pocket Pal using procedural geometry and joint rotations. No downloaded character meshes, animation clips or commercial character assets are included. Familiar avatar conventions and simple shapes are shared across many designs. See LICENSE for the project code. Third-party components retain their own licenses.

## Files and testing

- index.html and style.css define the responsive editor.
- app.js manages controls, validation and exports.
- character.js builds the rig and geometry. motion.js poses it. model.js handles rendering and capture.
- print.js builds and smooths STL and 3MF meshes. print-worker.js runs the export off the main thread in supported browsers.

Smoke test after changes: load the default model, adjust the smile after choosing Happy, change brow shape, try different watch and glove colors, select curls, glasses and a different pants color, save a design, shuffle and reopen it. Verify the PNG has a transparent background. Test drag and zoom in a narrow viewport.

## Third-party components

Bundled under vendor so the app does not depend on third-party CDNs at runtime.

- [gifenc 1.0.3](https://www.npmjs.com/package/gifenc/v/1.0.3), MIT license in gifenc-LICENSE.txt.

- [Three.js 0.160.0](https://www.npmjs.com/package/three/v/0.160.0) classic build, MIT license in THREE-LICENSE.txt.

Legacy dependencies retained in the repository are unused by the editor.

- [MediaPipe Tasks Vision 0.10.22-rc.20250304](https://www.npmjs.com/package/@mediapipe/tasks-vision/v/0.10.22-rc.20250304), including the SIMD and fallback runtimes, Apache 2.0 in Apache.txt.
- [Google MediaPipe Face Landmarker float16 v1](https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task) saved as face.task. See the [model documentation](https://ai.google.dev/edge/mediapipe/solutions/vision/face_landmarker) for intended use and limitations.

