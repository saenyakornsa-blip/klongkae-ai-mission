# Changelog — klongkae-ai-mission

บันทึกประวัติการเปลี่ยนแปลงเวอร์ชันของแอปพลิเคชัน **การเสริมพลังการจัดการเรียนรู้เชิงรุกด้วย AI-Prompt ครูไทย** ตามมาตรฐาน Semantic Versioning (`vMAJOR.MINOR.PATCH`)

- `PATCH` (`+0.0.1`): แก้ไขบั๊ก ปรับ UI/CSS เล็กน้อย แก้ไขข้อความ หรือปรับ Security Rules
- `MINOR` (`+0.1.0`, รีเซ็ต PATCH=0): เพิ่มฟีเจอร์ใหม่ แท็บ/เกม/โมดูลใหม่ หรือปรับปรุงหน้าจอสำคัญ
- `MAJOR` (`+1.0.0`, รีเซ็ต MINOR/PATCH=0): เปลี่ยนสถาปัตยกรรมหลักหรือมี Breaking Change

---

## [v2.12.1] - 2026-12-23
### Fixed
- **Guest Visit Counter (`klongkae_guest_visits`):** แก้ไขบั๊กที่โหมดผู้ชมทั่วไปไม่ถูกนับสถิติรายวันเลย สาเหตุเพราะเมื่อเอกสารรายวันยังไม่มีใน Firestore คำสั่ง `ref.update()` จะถูก Security Rules คืน `permission-denied` แทน `not-found` ทำให้ fallback `ref.set()` ไม่เคยทำงาน (และ `sessionStorage` ถูกตั้งค่าล่วงหน้าไปแล้ว) → เปลี่ยนเป็น atomic `ref.set(payload, { merge: true })` ร่วมกับ `FieldValue.increment(1/0)`, เพิ่ม `in-flight` guard, ข้ามเมื่อมี `firebaseAuth.currentUser`, และบันทึก `sessionStorage` เฉพาะหลัง `.then()` สำเร็จเท่านั้น

## [v2.12.0] - 2026-12-22
### Added & Improved
- **Admin Live Overview HUD:** ปรับกล่องมุมขวาบน (`#player-hud-card`) สำหรับบัญชี Admin ให้แสดงสถิติภาพรวมสดของห้องอบรมปัจจุบัน (จำนวนครู, จำนวนคนที่ผ่าน 3/3 ช่วงหลัก, ร้อยละความสำเร็จ และค่าเฉลี่ยภารกิจต่อคน พร้อม Progress Bar ทั้งห้อง) โดยคงปุ่มเครื่องมือวิทยากร (`คลัง 344 Prompts เสริม`, `สุ่มภารกิจ`, `เสียง`) ไว้ครบ
- **User Management Admin Row Styling:** เพิ่มแถบคาดสีครามด้านซ้าย (`border-l-4 border-l-indigo-500`) และพื้นหลังสีครามอ่อนให้แถว Admin ในตารางจัดการผู้ใช้ พร้อมแทนที่คอลัมน์ภารกิจ/XP ด้วยข้อมูลการใช้งานจริงสำหรับ Admin (`🛡️ ผู้ดูแลหลัก / วิทยากรร่วม`, จำนวนครั้งเข้าใช้งาน, เวลาใช้งานล่าสุด, และป้าย `ไม่นับคะแนน XP`)
- **UI Polish — `AI-Prompt Studio` Pill:** ปรับ `<p>` เป็น `leading-7` และเปลี่ยนป้ายสีเหลือง `AI-Prompt Studio` เป็น `inline-flex items-center leading-none align-baseline` เพื่อไม่ให้กรอบเกยสระภาษาไทยของบรรทัดข้างเคียง

## [v2.11.1] - 2026-12-22
### Fixed
- **Firestore Map Deep-Merge Bug:** แก้ไขปัญหาการยกเลิกติ๊กภารกิจ/ล้างข้อความแล้วข้อมูลเก่ายังค้างอยู่ใน Cloud Firestore โดยเปลี่ยน `saveAdminTeacherMissions()` และ `resetTeacherProgress()` จาก `.set(..., { merge: true })` เป็น `.update(...)` เพื่อแทนที่ map `completed`/`notes`/`quizSolved` ทั้งก้อน และเปลี่ยน `saveState()` เป็น `.set(payload, { mergeFields: Object.keys(payload) })` เพื่อคงความสามารถสร้างเอกสารใหม่พร้อมแทนที่ map ที่อัปเดตจริงโดยไม่แตะฟิลด์สิทธิ์หรือผลสอบ

## [v2.11.0] - 2026-12-22
### Changed & Added
- **Adaptive 2–3 Step Chains (ตามประเภทชิ้นงาน):** ปลดล็อก hardcode `3` ขั้นใน `studio.html` ให้รองรับโซ่คำสั่งแบบยืดหยุ่น: คง **3 ขั้นละเอียด** สำหรับแผนการสอน/วิจัย/ว.PA/ผู้บริหาร (`M01–M10`, `A04`, `A05`, `E01`, `E02`) และยุบ **2 ขั้นกระชับ** พอดี 1 หน้า A4 สำหรับกลุ่ม One-Page & สื่อ (`S01`, `A01`, `A02`, `A03`)
- **ตัดความซ้ำซ้อนหัวข้อ SAR/ว.PA:** ปรับ Fallback Prompt และ `M01` ขั้นที่ 1 ให้แสดงหัวข้อ *"ร่องรอยที่ใช้ต่อยอด SAR / ว.PA ได้ทันที"* เฉพาะขั้นตอนปิดจบครั้งเดียว
- **Canva Smart Adapter (`#S01`):** ปรับ `#S01` ให้รองรับ 4 รูปแบบสื่อที่ตรงกับงานเช้าจริง (ใบงาน/Lab Sheet, ป้ายฐาน/Flash Cards/กฎทอง, การ์ดดักจุดพลาด/Buddy Pass/อินโฟกราฟิกผู้ปกครอง, โปสเตอร์/Executive Infographic) พร้อม `recommendCanvaFormat()` เลือกรูปแบบอัตโนมัติตามภารกิจต้นทางและเพิ่ม Prompt สำหรับวางใน Canva Magic Design
- **ปรับฟิลด์เฉพาะภารกิจ (`M03`, `M06`, `A02`):** ปรับช่องกรอก `M03` ให้ระบุชั้นสอนคละและสัดส่วนเด็ก, ปรับ `M06` เป็นศัพท์ปฐมวัย (หน่วยการจัดประสบการณ์/พัฒนาการ 4 ด้าน) และหยุดดึงปัญหา *ก่อนสอน* (`studentGap`) ไปเติมทับช่องผล *หลังสอน* (`evidenceResult`) ของ `A02`/`A03`
- **Link Hygiene Guard:** แจ้งเตือนทันทีทั้งใน `studio.html` และ `index.html` เมื่อตรวจพบลิงก์ `canva.com/chat/`, ลิงก์แก้ไข `/edit`, ลิงก์ซ้ำกับภารกิจอื่นของตนเอง หรือคำแนะนำสำหรับ `#S01` เมื่อวางลิงก์ Google Docs แทน `canva.link`

## [v2.10.0] - 2026-12-21 (`12cc914`)
### Added
- ระบบติดตามสถิติการใช้งานสำหรับผู้ดูแลระบบเท่านั้น (Admin-only User Activity Telemetry) ฝังฟิลด์ `loginCount`, `firstSeenAt`, `lastActiveAt`, `tabVisits` และ `activityLog` (rolling 40 รายการ) ใน `klongkae_teachers/{uid}` พร้อม debounce 25 วินาที
- ระบบนับผู้ชมทั่วไปรายวันแบบไม่ระบุตัวตน (Write-Only Monotonic Guest Counter) ใน `klongkae_guest_visits/{sessionId}_{YYYY-MM-DD}` พร้อม `firestore.rules` และ `sessionStorage` deduplication
- หน้าต่าง **Admin Activity Hub** (`#activity-hub-modal`), **Per-User Timeline** (`#user-activity-modal`) และปุ่มส่งออกไฟล์ CSV (UTF-8)

## [v2.9.0] - 2026-12-21 (`4d594a2`)
### Added
- **Arcade Hub 4 เกม** โดยแยกโมดูล `arcade-games.js` (`59.2 KB`) โหลดแบบ Lazy-load (`0 KB` initial load overhead): `AI Block Stack` (Tetris 10×20), `Prompt Builder Sprint` (60s), และ `Hallucination & PDPA Hunter` (45s)
- ด่านที่ 4 **`🔥 หฤโหด (Insane)`** ในเกม `AI Prompt Catcher` พร้อมบอสแมวจอมซนขว้างก้างปลาโค้งพาราโบลา (สุ่ม 1 ตัว → 2 ตัวซ้าย–ขวา) และสะพานรางวัลรวม `recordArcadeHubResult()`

## [v2.8.0] - 2026-12-21 (`1906f28`)
### Fixed
- แก้ไขบั๊ก `#M06–#M10` ID collision ข้ามไฟล์ (`studio-data.js` `id: "06".."10"` → `"11".."15"`) และจับคู่ภารกิจด้วย `code` ก่อนเสมอ
- แก้ไข `saveState()` ให้ตรวจสอบ `firebaseAuth.currentUser` พร้อม `.catch()` Toast และป้องกัน `onSnapshot` เขียนทับ `pendingStudioCompletion`
### Added
- แผง **Admin 18-Mission Editor** (`#admin-missions-modal`) สำหรับแก้ไขสถานะภารกิจให้ครูเป็นรายคน
- ระบบประกาศกลางของเว็บไซต์ (**Banner + Popup + Admin Editor**) จัดเก็บใน `system_workshops_registry.announcement`

## [v2.7.0] - 2026-12-21 (`6997de6`, `afff18c`, `78b32b9`, `3e2ad2e`)
### Changed & Fixed
- ปรับโฉมแท็บนิทรรศการผลงานออนไลน์เป็น **Padlet Wall 2.0** (Masonry 4–5 คอลัมน์, วอลเปเปอร์ 4 แบบ, Smart Thumbnails, ค้นหาสด, Lightbox/Slideshow)
- คัดแยกบัญชีแอดมิน (`CORE_ADMIN_EMAILS`) ออกจากทุกสถิติและบอร์ดนิทรรศการ พร้อมปุ่มสลับสิทธิ์ `🛡️ Admin` ในคลิกเดียว
- แก้ปัญหาหน้าจอล้นแนวนอนในตาราง Leaderboard และ User Management Modal
- แก้การจำแนกป้าย `canva.link` และปรับสัดส่วนหน้าจอ/แท็บบนมือถือ

## [v2.6.0] - 2026-12-21 (`405374e`, `50f0900`, `370f757`)
### Added & Changed
- ระบบแยกสิทธิ์ **Public Showcase** vs **Room-Gated Login** (2-layer rules), ปิด auto-provision ห้องปลอม และแก้การตัดบรรทัดป้าย `Admin Hub`
- ออกแบบปุ่มเมนูนำทาง 7 แท็บใหม่พร้อมสถานะ Active, Ready และ Deactive (Locked)
- เพิ่ม Double-Submit Lock ให้แบบทดสอบก่อน–หลังเรียนและแบบประเมินความพึงพอใจ (ส่งได้ครั้งเดียว) พร้อมปุ่ม Admin รีเซ็ตเฉพาะผลสอบ (`resetTeacherAssessmentOnly`)

## [v2.5.0] - 2026-12-21 (`2087a55`, `c1a83d6`, `b1c2199`)
### Added & Fixed
- เพิ่ม Footer หน่วยงานทางการ (`กลุ่มงานพัฒนาระบบการจัดการศึกษาตลอดชีวิต กลุ่มนิเทศ ติดตามและประเมินผล`), อีเมล, LINE ID และป้ายเลขเวอร์ชันใน `index.html` และ `studio.html`
- แก้ไขระบบบันทึกผลแบบทดสอบก่อน–หลังเรียนและแบบประเมินความพึงพอใจบนคลาวด์ พร้อมปรับ `firestore.rules` ให้รองรับอย่างปลอดภัย
