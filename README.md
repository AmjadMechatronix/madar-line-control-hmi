# Madar Line Control & HMI Simulator

Browser-based PLC logic and 3D HMI simulator for a bottling line (feeding, filling, capping, labeling, and inspection/reject). Built so we can test interlocks, alarms, and operator screens before wiring the physical cabinet.

Status: work in progress. The simulation logic and operator UI run locally; this repo holds the modular source files.

![Line control and HMI screenshot](docs/media/hmi-dashboard.png)

## Files

- `page.html`: shell layout, styles, and screen containers
- `engine.js`: simulation loop and time scaling (0.25x, 1x, 4x, 8x)
- `plc.js`: state machine, start permissives, E-stop, alarms, and I/O mapping
- `plant.js`: station motion and bottle flow logic
- `hmi.js`: operator dashboard screens (overview, stations, interlocks, recipes, manual mode, alarms, trends, I/O, maintenance)
- `ui.js`: buttons, fault injection, and control wiring
- `view.js`: 3D line viewport (orbit, pan, zoom)
- `build.ps1`: bundles source files and local CAD meshes into one standalone HTML file

## What you can test in the bundled app

- Press the red E-stop button, release it, hit Reset, then Start.
- Open the fault dropdown and trigger "out of caps" to check the alarm banner and recovery sequence.
- Click any sensor in the I/O screen to trace its wire back to the cabinet.
- Demo login PINs: operator `1111`, technician `2222`, engineer `3333`.

Mouse controls in the 3D view: left-drag to rotate, right-drag to pan, scroll to zoom.

## Note on meshes and schematics

`build.ps1` embeds local CAD mesh `.bin` files that are too large to keep in git, so cloning this repo alone will not produce the full 3D bundle yet. Adding lightweight procedural meshes for a browser demo is on the list.

This simulator is for timing, motion, and control checks. Cabinet layout, worker positions, and I/O addresses are proposals, not shop-floor wiring schematics.

## بالعربية

محاكي تحكم وواجهة مشغل (HMI) ثلاثية الأبعاد لخط إنتاج قوارير (تغذية، تعبئة، تغطية، ليبل، فحص ورفض) لاختبار التوقيت والأعطال وشروط التشغيل قبل تنفيذ الطبلون الحقيقي.

ملفات المصدر مقسمة بين المنطق (`plc.js`) والحركة (`plant.js`) والشاشات (`hmi.js`) والعرض ثلاثي الأبعاد (`view.js`). ملاحظة: المحاكاة لأغراض التجربة والتوقيت فقط وليست مخطط تنفيذ كهربائي.
