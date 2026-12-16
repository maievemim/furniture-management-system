# แหล่งที่มาของโมเดล 3D

ใช้เฉพาะไลเซนส์ CC0 หรือ CC-BY ไฟล์ .glb แต่ละไฟล์ต้องไม่เกิน 5 MB หลังบีบด้วย gltf-transform

## สินค้าตัวอย่าง (สัปดาห์ที่ 1)

โมเดลและรูปทั้งหมดมาจาก [Poly Haven](https://polyhaven.com) ไลเซนส์ **CC0** (ใช้ได้ฟรีโดยไม่ต้องให้เครดิต แต่บันทึกไว้เพื่ออ้างอิงในเล่ม)
ชื่อและราคาสินค้าเป็นค่าตัวอย่าง ไม่ใช่สินค้าจริงของร้าน

| SKU | ไฟล์ใน bucket `models` | โมเดลต้นฉบับ | ผู้สร้าง | ลิงก์ | ไลเซนส์ | ขนาดไฟล์ |
| --- | --- | --- | --- | --- | --- | --- |
| SF-001 | glb/sf-001.glb | Sofa 02 | Poly Haven | https://polyhaven.com/a/sofa_02 | CC0 | 215 KB |
| TB-001 | glb/tb-001.glb | Modern Coffee Table 01 | Poly Haven | https://polyhaven.com/a/modern_coffee_table_01 | CC0 | 259 KB |
| BD-001 | glb/bd-001.glb | Gothic Bed 01 | Poly Haven | https://polyhaven.com/a/GothicBed_01 | CC0 | 853 KB |
| SH-001 | glb/sh-001.glb | Drawer Cabinet | Poly Haven | https://polyhaven.com/a/drawer_cabinet | CC0 | 595 KB |
| CH-001 | glb/ch-001.glb | Dining Chair 02 | Poly Haven | https://polyhaven.com/a/dining_chair_02 | CC0 | 564 KB |

ขั้นตอนที่ใช้: ดาวน์โหลด glTF ความละเอียด 1k → แปลงเป็น .glb texture เป็น JPEG 1024px (ไม่ใช้ meshopt เพราะ model-viewer อ่านไม่ได้)
เดิมบีบ texture เป็น WebP แต่ Scene Viewer (AR บน Android) อ่าน WebP ไม่ได้ ทำให้กล้องเปิดแต่ไม่มีโมเดล จึงแปลงเป็น JPEG ทั้งหมดแล้ว (16 ธ.ค. 2569)
รูปสินค้า (`thumbs/<sku>-studio.webp`, 800×600) ทีมเรนเดอร์เองจากโมเดลข้างบนด้วย three.js แบบภาพถ่ายสตูดิโอ (แสงสตูดิโอ เงาบนพื้น ฉากหลังเบจ)
ด้วย `node scripts/render-studio-thumbs.mjs` จึงเป็นภาพเรนเดอร์ ไม่ใช่ภาพถ่ายสินค้าจริง (เดิมใช้ภาพ render ของ Poly Haven)

## คำสั่งบีบไฟล์

```bash
npx @gltf-transform/cli@4 optimize input.gltf output.glb --compress false --instance false --texture-compress false --texture-size 1024
npx @gltf-transform/cli@4 jpeg output.glb output.glb --formats "*" --quality 85
```

ไฟล์ AR สำหรับ iPhone: Quick Look อ่านได้แค่ `.usdz` ระบบเก็บไฟล์คู่กับโมเดลที่ `usdz/<ชื่อเดียวกับ .glb>.usdz`
(หน้าแอดมินสร้างให้ตอนบันทึกสินค้า ส่วนสินค้าที่มีอยู่แล้วใช้ `node --env-file=.env.local scripts/generate-usdz.mjs`)
USDZ เก็บ texture แบบไม่บีบและรูปทรงเป็นข้อความ ไฟล์จึงใหญ่กว่า .glb 2–4 เท่า ต้องไม่เกิน 5 MB (เตียงที่ปั้นเองจึงลดความละเอียดรูปทรงลง)

กฎของไฟล์ที่ใช้กับ AR ได้ (หน้าอัปโหลดในแอดมินตรวจให้แล้ว):
- texture เป็น JPEG หรือ PNG เท่านั้น ห้าม WebP / AVIF / KTX2
- ห้ามบีบแบบ meshopt และไม่ใช้ GPU instancing (`--instance false`)

```bash
# ตรวจไฟล์ที่มีอยู่: ถ้า extensionsRequired มี EXT_texture_webp ให้แปลงด้วยคำสั่ง jpeg ด้านบน
npx @gltf-transform/cli@4 inspect model.glb
```

แหล่งโมเดลฟรีอื่นๆ: Kenney Furniture Kit (CC0), Sketchfab (กรอง Downloadable + CC-BY/CC0)

## ภาพประกอบหน้าแรก (`public/home/`)

`hero-room.jpg` ภาพแบนเนอร์หน้าแรก จาก Pexels "Interior Design of Living Room" https://www.pexels.com/photo/interior-design-of-living-room-20285350/
ใช้ภายใต้ Pexels License (ใช้ฟรี แก้ไขได้ ไม่บังคับให้ระบุที่มา) https://www.pexels.com/license/
`ar-room.jpg` เรนเดอร์ด้วย three.js จากโมเดลตัวอย่างข้างบน (CC0)
`planner.jpg` เป็นภาพหน้าจอของหน้าจัดห้อง 3D ในระบบนี้เอง ไม่มีภาพจากแหล่งอื่น
`search-sofa.webp`, `search-chair.webp`, `search-table.webp` (ภาพประกอบค้นหาด้วยรูป) สำเนาจาก `assets/samples/` เป็นภาพเรนเดอร์ของทีมจากโมเดล Poly Haven (CC0) เก็บในเว็บเองเพื่อไม่ให้หายเมื่อไฟล์ใน Storage เปลี่ยนชื่อ

## โมเดลที่ทีมสร้างเอง (`assets/custom/`)

| SKU | ชื่อ | ขนาด ก×ล×ส (ซม.) | วิธีสร้าง |
| --- | --- | --- | --- |
| BW-001 | ชามซุปเซรามิก 2 หู | 18 × 14 × 8 | ทีมผู้จัดทำสร้างด้วยโค้ด three.js จากรูปถ่ายและขนาดที่วัดจากของจริง (`scripts/make-bowl.mjs`) ไม่ใส่ลวดลายหรือโลโก้ของแบรนด์ |
| BW-001 (มีลาย) | ชามซุปเซรามิก 2 หู ลายหมี | 18 × 14 × 8 | โมเดลเดียวกัน + ลายที่คลี่จากรูปถ่ายของทีม (`assets/custom/decals/`) ไฟล์ `bw-001-decal.glb` **ลายเป็นเครื่องหมายการค้าของ Bear Brand / Nestlé ใช้ทดลองภายในเท่านั้น ไม่ขึ้นเว็บสาธารณะ** |

## รูปสินค้าจริงจากร้าน (`assets/โต๊ะ/`)

| SKU | ชื่อ | ขนาด ก×ล×ส (ซม.) | ที่มา |
| --- | --- | --- | --- |
| 1234 | โต๊ะทานข้าว | 150 × 70 × 75 | รูปถ่ายโดยบริษัท เรืองศิลป์เฟอร์นิแลนด์ จำกัด (`โต๊ะอเนกประสงค์สีขาวขนาด 150 x 70 x 75 cm.png`) ใช้ในโครงงานนี้ได้ |

## สินค้าชุดมินิมอล/โมเดิร์น (`assets/minimal/`)

รายการอยู่ใน `scripts/minimal-products.mjs` 17 ชิ้น **ชื่อและราคาเป็นข้อมูลตัวอย่าง ไม่ใช่สินค้าจริงของร้าน**
ขนาดในฐานข้อมูลวัดจากโมเดลจริง (`assets/minimal/dims.json`) รูปสินค้า (`thumbs/<sku>-<hash>.webp`) เป็นภาพเรนเดอร์แบบสตูดิโอ ไม่ใช่ภาพถ่าย

### โมเดลจาก Poly Haven (CC0)

| SKU | โมเดลต้นฉบับ | ลิงก์ | หมายเหตุ |
| --- | --- | --- | --- |
| TB-101 | Side Table 01 | https://polyhaven.com/a/side_table_01 | |
| TB-102 | Coffee Table Round 01 | https://polyhaven.com/a/coffee_table_round_01 | |
| TB-103 | Modern Coffee Table 02 | https://polyhaven.com/a/modern_coffee_table_02 | |
| TB-104 | Wooden Table 02 | https://polyhaven.com/a/wooden_table_02 | |
| TB-105 | Small Wooden Table 01 | https://polyhaven.com/a/small_wooden_table_01 | |
| CB-101 | Modern Wooden Cabinet | https://polyhaven.com/a/modern_wooden_cabinet | |
| CB-102 | Wooden Display Shelves 01 | https://polyhaven.com/a/wooden_display_shelves_01 | หมุน -90° ให้ด้านหน้าหัน +Z |
| SH-101 | Steel Frame Shelves 02 | https://polyhaven.com/a/steel_frame_shelves_02 | |
| SH-102 | Steel Frame Shelves 03 | https://polyhaven.com/a/steel_frame_shelves_03 | |
| CH-101 | Modern Arm Chair 01 | https://polyhaven.com/a/modern_arm_chair_01 | |
| CH-102 | Mid Century Lounge Chair | https://polyhaven.com/a/mid_century_lounge_chair | |
| CH-103 | Painted Wooden Chair 01 | https://polyhaven.com/a/painted_wooden_chair_01 | |
| CH-104 | Metal Stool 02 | https://polyhaven.com/a/metal_stool_02 | |
| CH-105 | Ottoman 01 | https://polyhaven.com/a/Ottoman_01 | |

ไม่ใช้ Steel Frame Shelves 01 เพราะสเกลในไฟล์ผิด (สูง 21 ม.)

### เตียงที่ทีมสร้างเอง

BD-101, BD-102, BD-103 ปั้นด้วย three.js ใน `scripts/studio/realisticBeds.js` (หัวเตียงบุผ้าแบบร่อง ที่นอน ผ้านวม ผ้าคลุม หมอน) เพราะ Poly Haven ไม่มีเตียงสไตล์มินิมอล ลายผ้าและลายไม้สร้างด้วยโค้ด ไม่มีไฟล์จากแหล่งภายนอก

### ขั้นตอนสร้าง

1. `node scripts/generate-minimal-products.mjs` ดาวน์โหลด/ปั้นโมเดล → บีบด้วย gltf-transform (texture JPEG, ไม่ใช้ meshopt/instancing) → วัดขนาด (ต้องต่ออินเทอร์เน็ต)
2. `node scripts/render-studio-thumbs.mjs --dir assets/minimal` สร้างรูปสินค้า
3. `node --env-file=.env.local scripts/upload-minimal-products.mjs` อัปโหลด (ชื่อไฟล์มี hash กันแคช) และเพิ่ม/อัปเดตตาราง `products`
