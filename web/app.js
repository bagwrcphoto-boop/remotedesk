"use strict";
const TOKEN = (location.hash.match(/t=([0-9a-f]+)/) || [])[1] || "";
const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);

const T = {
  th: {
    vpn: "VPN", security: "ความปลอดภัย", this_node: "เครื่องนี้",
    st_ready: "พร้อมให้รีโมท · LAN + VPN", st_lan: "พร้อมเฉพาะในวง LAN", st_login: "ต้องล็อกอิน Tailscale", st_nord: "ยังไม่มี RustDesk", st_nots: "ยังไม่มี Tailscale",
    hint_login: "ยังไม่ได้ล็อกอิน Tailscale", hint_off: "VPN ปิดอยู่ — ไซต์อื่นรีโมทเข้ามาไม่ได้", hint_nord: "ยังไม่ได้ติดตั้ง RustDesk", hint_nots: "ยังไม่ได้ติดตั้ง Tailscale",
    do_login: "ล็อกอิน", do_on: "เปิด VPN", do_install: "ดาวน์โหลด",
    link_on: "tunnel up", link_off: "tunnel down", link_login: "login required", link_none: "no tailscale",
    f_name: "ชื่อเครื่อง", f_lan: "LAN", f_vpn: "VPN", f_id: "RustDesk ID", f_pw: "รหัสผ่าน",
    pw_note: "รหัสถาวรของ RustDesk สำหรับเข้าแบบไม่ต้องมีคนกดรับ ตั้งรหัสต้องเปิดแอปแบบผู้ดูแลระบบ",
    scan_mobile: "สแกนด้วยมือถือ",
    devices: "เครื่องทั้งหมด", n_dev: (o, a) => `${o} ออนไลน์ · ทั้งหมด ${a} เครื่อง`,
    search: "ค้นหา ชื่อ / IP / ผู้ใช้ / รุ่น / SN", remote: "รีโมท", file: "ส่งไฟล์", online: "ออนไลน์", offline: "ออฟไลน์",
    no_peers: "ยังไม่มีเครื่องอื่น — ติดตั้ง Tailscale บนเครื่องที่ไซต์งานแล้วล็อกอินบัญชีเดียวกัน",
    no_match: "ไม่พบเครื่องที่ค้นหา", no_peers_short: "ยังไม่มีเครื่องอื่นในเครือข่าย",
    manual: "ต่อด้วย IP / RustDesk ID", manual_ph: "100.x.x.x หรือ 123456789", connect: "เชื่อมต่อ",
    manual_note: "ต่อผ่าน IP ได้เมื่อปลายทางเปิด Enable direct IP access ใน RustDesk แล้ว",
    inbox: "กล่องรับไฟล์", recv_btn: "รับไฟล์", open_folder: "เปิดโฟลเดอร์", no_files: "ไม่มีไฟล์รอรับ",
    send_to: "ส่งไฟล์ไป", drop: "ลากไฟล์มาวาง หรือคลิกเพื่อเลือก", send_btn: "ส่ง", sending: "กำลังส่ง…", cancel: "ยกเลิก",
    sent_ok: "ส่งแล้ว", pick: "เลือกไฟล์ก่อน", opening: "กำลังเปิด RustDesk → ",
    sec_title: "ความปลอดภัยและการตั้งค่า",
    sec_ts: "เชื่อมต่อผ่าน VPN ที่เข้ารหัส", sec_ts_d: "Tailscale เข้ารหัสทุกการเชื่อมต่อ เห็นกันเฉพาะเครื่องในบัญชีคุณ",
    sec_rd: "ติดตั้ง RustDesk แล้ว", sec_rd_d: "ตัวคุมหน้าจอ ใช้ได้ทั้ง Windows / Mac / Linux",
    sec_pw: "ตั้งรหัสผ่านถาวรแล้ว", sec_pw_d: "อย่างน้อย 8 ตัว และไม่ส่งให้คนอื่น",
    sec_direct: "เปิด Direct IP access ใน RustDesk", sec_direct_d: "Settings → Security → Enable direct IP access (ทำครั้งแรกบนทุกเครื่องปลายทาง)",
    open_rd: "เปิด RustDesk",
    sec_shield: "ปิดรับการเชื่อมต่อชั่วคราว (Shields Up)", sec_shield_d: "เครื่องอื่นรีโมทเข้ามาไม่ได้ แต่เครื่องนี้ยังรีโมทออกไปได้",
    setup: "ตั้งค่าครั้งแรก (ทำทุกเครื่อง)",
    st1: "ติดตั้ง Tailscale:", st2: "ล็อกอิน Tailscale บัญชีเดียวกันทุกเครื่อง (สวิตช์ VPN ด้านบน)",
    st3: "ติดตั้ง RustDesk:", st4: "ใน RustDesk เปิด Enable direct IP access แล้วกด ↻ ที่ช่องรหัสผ่านเพื่อตั้งรหัส",
    st5: "จัดการเครื่องในเครือข่ายที่", login_opened: "เปิดหน้าล็อกอินในเบราว์เซอร์แล้ว",
    edit_title: "ตั้งชื่อ / จัดกลุ่ม", orig_name: "ชื่อเดิม", disp_name: "ชื่อที่แสดง", group: "กลุ่ม (ไซต์งาน)", group_ph: "เช่น ไซต์อมตะ, สำนักงานใหญ่",
    reset: "ใช้ชื่อเดิม", save: "บันทึก", all: "ทั้งหมด", ungrouped: "ไม่ได้จัดกลุ่ม", n_grp: (o, a) => `${o}/${a} ออนไลน์`, edit: "แก้ชื่อ/กลุ่ม", saved: "บันทึกแล้ว",
    note: "โน้ต (ผู้ติดต่อ, ปัญหาที่เคยแก้)", note_ph: "เช่น คุณเอ 08x-xxx-xxxx · เปลี่ยนไดรเวอร์ปริ้นเตอร์แล้ว 12/12",
    test: "ทดสอบ", direct: "ตรง", relay: "relay", no_reply: "ไม่ตอบ", seen: "ออนไลน์ล่าสุด", ago_m: (n) => `${n} นาทีที่แล้ว`, ago_h: (n) => `${n} ชม.ที่แล้ว`, ago_d: (n) => `${n} วันที่แล้ว`,
    bell_on: "แจ้งเตือน LINE เมื่อหลุด/กลับมา: เปิด", bell_off: "แจ้งเตือน LINE เมื่อหลุด/กลับมา: ปิด", need_line: "ใส่ LINE token ในหน้าตั้งค่าก่อน",
    settings: "ตั้งค่า", line_title: "แจ้งเตือนทาง LINE",
    line_help: "ใช้บอท LINE Official Account (Messaging API) ใส่ Channel access token และ ID ผู้รับ แล้วกดกระดิ่งบนการ์ดเครื่องที่ต้องการเฝ้า",
    line_to: "ID ผู้รับ (userId หรือ groupId)", line_test: "ส่งข้อความทดสอบ", line_ok: "ส่งข้อความทดสอบแล้ว เช็กใน LINE",
    line_bg: "เมื่อเปิดแจ้งเตือนอย่างน้อย 1 เครื่อง โปรแกรมจะทำงานต่อเบื้องหลังแม้ปิดหน้าต่าง (เช็กทุก 1 นาที)",
    go_more: "เมนูลัด", go_screen: "รีโมท (ควบคุมหน้าจอ)", go_file: "ส่ง/รับไฟล์ (RustDesk)", go_cp_ip: "คัดลอก IP VPN", go_cp_id: "คัดลอก RustDesk ID", go_noid: "ยังไม่มี ID — ลงตัวติดตั้งใหม่ที่เครื่องนี้", go_ping: "เช็กเครื่อง (ping)",
    go_cp_ip_ok: (v) => `คัดลอก IP ${v} แล้ว`, go_cp_id_ok: (v) => `คัดลอก RustDesk ID ${v} แล้ว`, go_pinging: (n) => `กำลังเช็ก ${n}…`, go_ping_ok: (n, ms) => `${n} ตอบกลับ ${ms} ms`, go_ping_bad: (n) => `${n} ไม่ตอบ`,
    go_file_open: "เปิดหน้าโอนไฟล์ ", go_last: "ต่อเครื่องล่าสุด", go_last_tip: "รีโมทเครื่องที่ต่อล่าสุด (Ctrl+R)",
    drill_none: "ไม่มีเครื่องในรายการนี้แล้ว",
    mg_tag: (n) => `ลงใหม่ · รวม ${n} IP`, mg_title: "IP ที่เคยใช้ (รวมเข้าเครื่องนี้แล้ว)", mg_help: "ลง Tailscale ใหม่แล้วได้ IP ใหม่ — ระบบรวมให้เพราะเป็นเครื่องเดียวกันจริง (SN หรือ MAC การ์ดแลนตรงกัน ไม่ได้ดูแค่ชื่อ) ถ้ารวมผิดกดแยกออก",
    mg_seen: (a) => `เห็นล่าสุด ${a}`, mg_cnt: (r, h) => `งานซ่อม ${r} · รีโมท ${h}`, mg_split: "แยกออก", mg_split2: "กดอีกครั้งเพื่อแยก", mg_split_ok: "แยกออกแล้ว",
    mg_ban: (n) => `รวมเครื่องที่ลงใหม่ให้แล้ว ${n} เครื่อง`, mg_ban2: (n) => `(IP เก่า ${n} อัน ซ่อนไว้)`, mg_del: "ลบ node เก่าใน Tailscale",
    nav_net: "เครือข่าย", net_open: "เปิด Omada", rj_title: "Monitor เครือข่าย Ruijie Cloud", om_title: "Monitor เครือข่าย Omada", om_help: "ล็อกอินด้วยบัญชี TP-Link ID ที่ใช้เข้า Omada · อ่านข้อมูลอย่างเดียว ไม่แก้ค่าใน Omada · รหัสเก็บเฉพาะในเครื่องของคุณ (ซิงก์ไปเครื่องผู้ดูแลของคุณ) · ถ้าเปิดยืนยันตัวตน 2 ชั้นไว้จะใช้ไม่ได้",
    om_email: "อีเมล TP-Link ID", om_pw: "รหัสผ่าน TP-Link ID", om_pw_keep: "(บันทึกไว้แล้ว — เว้นว่างถ้าไม่เปลี่ยน)", om_ctrl: "ที่อยู่ controller", om_save: "บันทึกและเชื่อมต่อ", om_clear: "ลบการเชื่อมต่อ", om_saving: "กำลังเชื่อมต่อ…",
    om_ok: (n, a) => `เชื่อมแล้ว · ${n} ไซต์ · อัปเดต ${a}`, om_err: (e) => `เชื่อมไม่สำเร็จ: ${e}`, om_none: "ยังไม่ได้เชื่อม Omada", om_cleared: "ลบการเชื่อมต่อ Omada แล้ว",
    net_setup: "ยังไม่ได้เชื่อม Omada — ไปที่ ตั้งค่า → Monitor เครือข่าย Omada", net_k_dev: "อุปกรณ์ออนไลน์", net_k_cli: "เครื่องที่ต่ออยู่", net_k_sw: "Switch", net_k_ap: "AP", net_k_upd: "อัปเดตล่าสุด",
    nd_down: (n) => `หลุด ${n}`, net_ok: "ปกติ", net_topo: "ผังเครือข่าย", net_list: "อุปกรณ์", net_clients: (n) => `${n} เครื่อง`, net_off_since: (a) => `หลุด ${a}`, net_up: (u) => `ออนไลน์ ${u}`,
    net_ban: (n, names) => `อุปกรณ์เครือข่ายหลุด ${n} ตัว · ${names}`, net_go: "ดูเครือข่าย", net_err_old: (e) => `ดึงข้อมูลล่าสุดไม่สำเร็จ (${e}) — แสดงข้อมูลเดิม`, net_cpu: "CPU", net_mem: "RAM", net_fw: "เฟิร์มแวร์", net_upg: "มีเฟิร์มแวร์ใหม่",
    inst_title: "ตัวติดตั้งสำหรับเครื่องลูกค้า",
    inst_help: "สร้างไฟล์ RemoteDesk-Setup.exe ไฟล์เดียว: ลง Tailscale + เข้าเครือข่ายของคุณ, ลง RustDesk, ตั้งรหัส และเปิด Direct IP ใช้ไฟล์เดิมได้ทุกเครื่อง แค่ดับเบิลคลิกแล้วกด Yes",
    inst_pw: "รหัสผ่าน RustDesk ของเครื่องลูกค้า (อย่างน้อย 8 ตัว)", inst_getkey: "สร้าง Auth key", inst_make: "สร้างไฟล์ติดตั้ง",
    inst_done: (d) => `สร้าง <b>RemoteDesk-Setup.exe</b> แล้วที่ <b>${d}</b> — ก๊อปไปเครื่องไหนก็ดับเบิลคลิก แล้วกด Yes · ไฟล์มี Auth key กับรหัสผ่าน อย่าส่งต่อทางแชต และลบออกจากเครื่องลูกค้าหลังติดตั้ง`,
    theme_dark: "เปลี่ยนเป็นธีมมืด", theme_light: "เปลี่ยนเป็นธีมสว่าง",
    groups: "กลุ่ม / ไซต์งาน", new_group: "สร้างกลุ่มใหม่", g_name: "ชื่อกลุ่ม", g_parent: "อยู่ภายใต้", g_noparent: "— กลุ่มหลัก —", g_color: "สี",
    g_address: "ที่อยู่ไซต์", g_contact: "ผู้ติดต่อ", g_phone: "เบอร์โทร", g_delete: "ลบกลุ่ม", g_delete_confirm: "กดอีกครั้งเพื่อลบ",
    g_edit: "แก้ไขกลุ่ม", g_addsub: "กลุ่มย่อย", g_noinfo: "ยังไม่มีที่อยู่/ผู้ติดต่อ — กดแก้ไขกลุ่มเพื่อเพิ่ม", moved_to: (n) => `ย้ายไป ${n} แล้ว`, g_moved: (n) => `ย้าย ${n} แล้ว`, g_drag: "ลากเพื่อย้ายกลุ่ม", drop_root: "ลากมาที่นี่ = ออกมาเป็นกลุ่มใหญ่สุด",
    none_group: "— ไม่จัดกลุ่ม —", g_deleted: "ลบกลุ่มแล้ว (เครื่องในกลุ่มย้ายไปกลุ่มแม่)", drag_hint: "ลากการ์ดเครื่องไปวางที่กลุ่มทางซ้ายเพื่อย้ายได้",
    inst_saved: "จำ key และรหัสไว้แล้ว — กดสร้างไฟล์ได้เลย ถ้าจะเปลี่ยนค่อยพิมพ์ทับ",
    history: "ประวัติ", hist_search: "ค้นหาเครื่อง / กลุ่ม / งานที่ทำ", h_when: "เวลา", h_device: "เครื่อง", h_group: "กลุ่ม", h_via: "ต่อผ่าน", h_dur: "นานประมาณ",
    via_vpn: "VPN (IP)", via_id: "RustDesk ID", dur_na: "—", dur_run: "กำลังรีโมท…", dur_fail: "ไม่มีการใช้งาน", n_hist: (n) => `${n} ครั้ง`,
    hist_empty: "ยังไม่มีประวัติ — กดรีโมทเครื่องไหน จะบันทึกไว้ที่นี่", hist_csv: "ส่งออก Excel (CSV)", hist_clear: "ล้างประวัติ", hist_clear2: "กดอีกครั้งเพื่อล้างทั้งหมด", hist_cleared: "ล้างประวัติแล้ว",
    hist_note: "เวลาที่ใช้ประมาณจากข้อมูลที่วิ่งผ่าน VPN ไปเครื่องนั้น ถ้าต่อด้วย RustDesk ID จะวัดไม่ได้ · ถ้าปิดโปรแกรมระหว่างรีโมท การวัดจะหยุด",
    bk_title: "สำรอง / ย้ายค่าตั้ง", bk_help: "ส่งออกกลุ่ม ชื่อเครื่อง โน้ต และรายการแจ้งเตือน เป็นไฟล์ไว้สำรองหรือย้ายไปเครื่องแอดมินเครื่องอื่น (ไม่รวม Auth key, รหัสผ่าน และ LINE token)",
    bk_export: "ส่งออกไฟล์สำรอง", bk_import: "นำเข้าไฟล์สำรอง", bk_saved: "บันทึกไฟล์สำรองแล้ว (โฟลเดอร์ดาวน์โหลด)",
    bk_confirm: (g, l, d) => `ไฟล์นี้มี <b>${g}</b> กลุ่ม · <b>${l}</b> เครื่อง (สำรองเมื่อ ${d})<br>นำเข้าแล้วจะ <b>แทนที่</b> กลุ่ม ชื่อเครื่อง และโน้ตที่มีอยู่ตอนนี้ทั้งหมด`,
    bk_do: "แทนที่ด้วยไฟล์นี้", bk_done: (g, l) => `นำเข้าแล้ว: ${g} กลุ่ม · ${l} เครื่อง`, bk_bad: "อ่านไฟล์ไม่ได้ — ต้องเป็นไฟล์ .json ที่ส่งออกจาก RemoteDesk",
    mob_title: "ดูบนมือถือ", mob_help: "ดูรายการเครื่อง สถานะ ป้ายเตือน และข้อมูลระบบจากมือถือได้ทุกที่ผ่าน VPN (ดูอย่างเดียว แก้ไขอะไรไม่ได้) · เมื่อเปิด โปรแกรมจะทำงานเบื้องหลังและเปิดเองตอนเปิดคอม",
    mob_s1: "ลงแอป Tailscale ในมือถือ แล้วล็อกอินบัญชีเดียวกับคอมนี้", mob_s2: "เปิด Tailscale ในมือถือ (สวิตช์ Connected)", mob_s3: "สแกน QR นี้ด้วยกล้องมือถือ แล้วกด “เพิ่มไปยังหน้าจอโฮม” ไว้เปิดครั้งหน้า",
    mob_copy: "คัดลอกลิงก์", mob_rotate: "สร้างลิงก์ใหม่", mob_rotate2: "กดอีกครั้ง — ลิงก์เก่าจะใช้ไม่ได้", mob_rotated: "สร้างลิงก์ใหม่แล้ว — สแกน QR ใหม่ในมือถือ",
    mob_note: "ลิงก์นี้มีรหัสลับ ใครได้ลิงก์ไปและอยู่ใน VPN เดียวกันจะดูข้อมูลได้ อย่าส่งต่อ ถ้าหลุดให้กดสร้างลิงก์ใหม่", mob_on: "เปิดดูบนมือถือแล้ว", mob_off: "ปิดดูบนมือถือแล้ว",
    rp_s_n: "งานทั้งหมด", rp_s_t: "เวลารีโมทรวม", rp_s_p: "เปลี่ยนอะไหล่", rp_s_l: "ซ่อมล่าสุด", hr: "ชม.", rp_add_btn: "บันทึกงานซ่อม", bk_export_s: "ส่งออก",
    rpf_all: "ทั้งหมด", rpf_sw: "ซอฟต์แวร์", rpf_part: "ฮาร์ดแวร์ / อะไหล่", rpf_site: "หน้างาน", rpf_self: "ลูกค้าแก้เอง",
    rw_remote: "รีโมท", rw_site: "หน้างาน", rw_shop: "รับเครื่องมาร้าน", rk_sw: "ซอฟต์แวร์ / Windows", rk_part: "เปลี่ยนอะไหล่", rk_app: "ติดตั้งโปรแกรม", rk_virus: "ล้างไวรัส / แคร็ก", rk_net: "ปริ้นเตอร์ / เน็ต", rk_other: "อื่น ๆ",
    rp_f_when: "วันที่", rp_f_where: "ทำที่", rp_f_kind: "ประเภทงาน", rp_f_text: "ซ่อมอะไรไป", rp_f_text_ph: "เช่น เปลี่ยน HDD เป็น SSD + ย้ายข้อมูลเดิม", rp_f_part: "อะไหล่ / รุ่น", rp_f_part_ph: "เช่น Kingston NV2 512GB (ถ้ามี)",
    rp_f_tk: "ผูกกับใบงาน", rp_f_tk_none: "— ไม่ผูก —", rp_saved: "บันทึกงานซ่อมแล้ว", rp_del: "ลบ", rp_del2: "กดอีกครั้งเพื่อลบ", rp_edit: "แก้ไข", rp_edited: "แก้ไขแล้ว", rp_before: "ก่อนแก้:", rp_saved2: "แก้ไขแล้ว", sc_title: "รันสคริปต์", sc_lib: "คลังสคริปต์", sc_new: "ใหม่", sc_name: "ชื่อ", sc_as: "· รันด้วยสิทธิ์ SYSTEM · นานสุด 45 นาที", sc_targets: "เครื่องที่จะรัน", sc_find: "ค้นหาเครื่อง", sc_all: "เลือกทั้งหมดที่แสดง", sc_none: "ล้าง", sc_save: "บันทึกลงคลัง", sc_run: (n) => `รันบน ${n} เครื่อง`, sc_run0: "เลือกเครื่องก่อน", sc_hist: "ประวัติการรัน", sc_hist_h: "สถานะอัปเดตเองทุก 5 วินาที", sc_empty_lib: "ยังไม่มีสคริปต์ที่บันทึกไว้", sc_empty_jobs: "ยังไม่เคยรัน", sc_sent: (n) => `ส่งงานไป ${n} เครื่องแล้ว`, sc_saved: "บันทึกสคริปต์แล้ว", sc_need: "ใส่สคริปต์ก่อน", sc_need_name: "ตั้งชื่อก่อนบันทึก", sc_st: { wait: "รอเครื่องออนไลน์", run: "กำลังรัน", ok: "จบแล้ว", fail: "ล้มเหลว", exp: "ไม่ได้รัน" }, sc_cancel: "ยกเลิกงานที่ยังรอ", sc_retry: "ลองยิงใหม่", sc_retrying: "กำลังยิงใหม่…", sc_reuse: "ใช้สคริปต์นี้อีก", sc_noout: "(ไม่มีข้อความ)", sc_nowin: "ไม่มีเครื่อง Windows", sc_code: (c) => `รหัสจบ ${c}`, sc_by: (b) => `สั่งจาก ${b}`, sc_confirm: (n) => `ยืนยัน · รันบน ${n} เครื่อง`, sc_danger: (k) => `⚠ พบคำสั่งอันตราย: ${k} — ตรวจให้ดีก่อนรัน`, sc_copy: "คัดลอกผล", sc_copied: "คัดลอกแล้ว", sc_trunc: "· ผลยาวเกิน ตัดมาแสดงส่วนท้าย", sc_grp: "เลือกตามกลุ่ม:", sc_rerun_fail: "รันซ้ำเฉพาะที่ล้มเหลว", sc_nofail: "ไม่มีเครื่องที่ล้มเหลว", sc_tab_run: "เขียน & รัน", sc_tab_hist: "ประวัติ", sc_step1: "เขียนสคริปต์", sc_step2: "เลือกเครื่อง", sc_next: "ถัดไป: เลือกเครื่อง →", sc_back: "← กลับไปแก้สคริปต์", sc_tab_preset: "คำสั่งสำเร็จรูป", af_title: "ค้นหาโปรแกรม (ทุกเครื่อง)", af_q: "พิมพ์ชื่อโปรแกรม เช่น Chrome, Office", af_n: (a, p) => `${a} โปรแกรม · ${p} เครื่อง`, af_pcs: (n) => `${n} เครื่อง`, af_none: "ไม่พบโปรแกรมที่ตรงกับคำค้น", af_note: "ข้อมูลจากรายการโปรแกรมที่เครื่องลูกส่งมา · กดชื่อโปรแกรมเพื่อดูว่าเครื่องไหนมี", af_type: "พิมพ์ชื่อโปรแกรมเพื่อค้นหา", af_ver: "เวอร์ชัน", sc_p_hint: "กดเลือกคำสั่ง แล้วเลือกเครื่องที่จะรัน", sc_cat_upd: "อัปเดต", sc_cat_app: "โปรแกรม", sc_cat_sys: "ระบบ", sc_cat_chk: "ตรวจสอบ", sc_f_all: "ทั้งหมด", sc_f_on: "ออนไลน์", sc_f_off: "ออฟไลน์", sc_c_pc: "เครื่อง", sc_c_grp: "กลุ่ม", sc_c_ip: "IP VPN", sc_c_st: "สถานะ", sc_c_win: "Windows", sc_c_code: "รหัสจบ", sc_c_when: "เวลา", sc_c_out: "ผลลัพธ์", sc_ok_h: "จบแล้ว = สคริปต์รันจบโดยไม่คืนรหัสข้อผิดพลาด · ดูผลลัพธ์เพื่อเช็กว่าได้ผลจริงไหม", sc_sel_n: (n, m) => `เลือก ${n} จาก ${m}`, sc_cap: (n) => `แสดง ${n} แถวแรก — ใช้ค้นหาหรือกรองกลุ่มเพื่อแคบลง`, sc_src_show: "ดูสคริปต์", sc_src_hide: "ซ่อนสคริปต์", sc_prog: (ok, f, w) => `สำเร็จ ${ok} · ล้มเหลว ${f} · รอ ${w}`, sc_view: "ดูผล", sc_nofilter: "ไม่มีเครื่องในสถานะนี้", sc_c_cli: "ไคลเอนต์", sc_cli_no: "ไม่รองรับ", sc_cli_old: "เก่า", sc_cli_none: "ไม่มีเอเจนต์", sc_upderr: (e) => `อัปเดตตัวเองไม่สำเร็จ: ${e}`, sc_warn_cli: (n) => `${n} เครื่องที่เลือกยังรันสคริปต์ไม่ได้ (ไคลเอนต์เก่ากว่า 1.30 หรือยังไม่ได้ลงตัวใหม่) — งานจะค้างที่ “รอเครื่องมารับ”`, sc_wait_h: "คำสั่งยิงตรงไปที่เครื่องทันที · เครื่องที่ปิดอยู่จะขึ้น “รอเครื่องออนไลน์” แล้วรันเองเมื่อเปิด (ภายใน 24 ชม.)", sc_hist_h2: "สถานะอัปเดตเองทุก 5 วินาที", sc_custom_edit: "แก้ชื่อโปรแกรมก่อนรัน", pu_title: "อัปเดต Windows ที่ค้าง", pu_none: "อัปเดตครบแล้ว ✓", pu_n: (n) => `ค้าง ${n} รายการ`, pu_install: "ติดตั้งอัปเดตทั้งหมด", pu_more: (n) => `และอีก ${n} รายการ`, pu_job: "ติดตั้งอัปเดต Windows (ทั้งหมด)", w_pupd: (n) => `ค้างอัปเดต ${n} รายการ`, is_pupd: "ค้างอัปเดต Windows", ovc_pupd: "ค้างอัปเดต", w_remote: "รีโมท", rp_nonote: "รีโมท (ยังไม่ได้บันทึกว่าแก้อะไร)",
    rp_auto: "ระบบตรวจพบ", rp_add: (a) => `ติดตั้งโปรแกรมใหม่: ${a}`, rp_rem: (a) => `ลบ: ${a}`, rp_hw: (w, a, b) => `${w} เปลี่ยน ${a} → ${b}`, rp_hw_ask: "ยังไม่มีบันทึกงานคู่กัน —",
    rp_none: "ยังไม่มีประวัติซ่อมของเครื่องนี้", rp_none_h: "กด “บันทึกงานซ่อม” เพื่อใส่งานหน้างาน หรือจดตอนรีโมท ระบบจะรวมไว้ที่นี่", rp_c_type: "ประเภท",
    tab_dev: "อุปกรณ์", dv_find: "ค้นหาอุปกรณ์", dv_find_ph: "ชื่อ รุ่น SN IP หรือ MAC", dv_csv: "ส่งออก CSV ทะเบียนอุปกรณ์", dv_find_h: "ค้นจากอุปกรณ์ของทุกเครื่อง · กดแถวเพื่อเปิดข้อมูลเครื่อง",
    dv_find_empty: "ยังไม่มีเครื่องไหนส่งข้อมูลอุปกรณ์มา (ต้องลงตัวติดตั้งรุ่น 1.4.2 ขึ้นไป)", dv_find_n: (n) => `มีอุปกรณ์ทั้งหมด ${n} รายการ — พิมพ์เพื่อค้นหา`, dv_find_no: "ไม่พบอุปกรณ์ที่ตรงกัน",
    dv_h_dev: "อุปกรณ์", dv_h_type: "ประเภท", dv_h_pc: "เครื่อง", dv_h_site: "ไซต์", dv_h_st: "สถานะ", dv_h_detail: "รายละเอียด", dv_h_id: "IP / SN / รหัส",
    dv_ready: "อุปกรณ์ใช้งานได้", dv_checked: "ตรวจล่าสุด", dv_t_pr: "ปริ้นเตอร์ใช้ได้", dv_t_mon: "จอภาพ", dv_t_bat: "สุขภาพแบต",
    dv_c_printers: "ปริ้นเตอร์", dv_c_nets: "การ์ดเครือข่าย", dv_c_drives: "ไดรฟ์แชร์ที่แมปไว้", dv_c_battery: "แบตเตอรี่", dv_c_monitors: "จอภาพ", dv_c_audio: "เสียง และ Bluetooth", dv_c_usb: "อุปกรณ์ USB", dv_c_lan: "อุปกรณ์ในวง LAN",
    dv_lan_h: "เครื่องที่เครื่องนี้เคยติดต่อในวงเดียวกัน", dv_drv_h: "ของผู้ใช้ที่ล็อกอินอยู่", dv_nbad: (n) => `${n} ตัวต้องดู`, dv_more: (n) => `+ อีก ${n} รายการ · ดูทั้งหมด`,
    dv_none: "ยังไม่มีข้อมูลอุปกรณ์ของเครื่องนี้", dv_none_h: "ติดตั้งตัวติดตั้งบนเครื่องนี้ แล้วข้อมูลจะมาเองทุก 30 นาที", dv_none_old: "เครื่องนี้ใช้ตัวติดตั้งรุ่นเก่า — กด “ติดตั้งซ้ำ / อัปเดต” เพื่อให้ส่งข้อมูลอุปกรณ์",
    dv_foot: "ในแต่ละหมวด ตัวที่ต้องดูขึ้นก่อน · สถานะตามที่ Windows ของเครื่องลูกรายงาน ณ เวลาตรวจล่าสุด (ทุก 30 นาที และตอนลูกค้ากดแจ้งปัญหา)",
    dv_default: "ตัวหลัก", dv_inuse: "ใช้งานอยู่", dv_soft: "ซอฟต์แวร์", dv_virtual: "ปริ้นเตอร์เสมือน", dv_prlan: "ต่อ LAN · พอร์ต IP", dv_usb_c: "ต่อ USB", dv_prshare: "แชร์จากเครื่องอื่น", dv_port: "พอร์ต",
    dv_jobs: (n) => `งานค้าง ${n} งาน`, dv_nojobs: "ไม่มีงานค้าง", dv_disabled: "ปิดอยู่", dv_wifioff: "ไม่ได้เชื่อมต่อ", dv_unplug: "ไม่ได้เสียบสาย", dv_weak: "สัญญาณอ่อน", dv_weak_h: "ต่ำกว่า 50%", dv_conn: "เชื่อมต่ออยู่", dv_sig: "สัญญาณ", dv_link: "ลิงก์",
    dv_reach: "เข้าถึงได้", dv_noreach: "เข้าไม่ได้", dv_noreach_h: "เครื่องปลายทางไม่ตอบ", dv_battery: "แบตเตอรี่", bt_good: "ดี", bt_wear: "เริ่มเสื่อม", bt_replace: "ควรเปลี่ยน", bt_health: "สุขภาพ (เทียบตอนใหม่)", bt_cap: "จุได้ตอนนี้ / ตอนใหม่", bt_cycles: "รอบชาร์จ",
    dv_monitor: "จอภาพ", dv_mon_off: "ไม่ได้ใช้งาน", dv_internal: "จอในตัว", dv_inch: (n) => `${n} นิ้ว`, dv_year: (y) => `ผลิต ${y}`, dv_drvbad: "ไดรเวอร์มีปัญหา", dv_notconn: "ไม่ได้เชื่อมต่อ", dv_paired: "จับคู่แล้ว",
    dv_working: "ทำงานปกติ", dv_removed: "ถอดออกแล้ว", dv_lastseen: (d) => `เห็นล่าสุด ${d}`, dv_resp: "ตอบสนอง", dv_stale: "ไม่ได้ติดต่อเมื่อเร็ว ๆ นี้", dv_gw: "เกตเวย์",
    dv_err_1: (c) => `Device Manager รหัส ${c} — ตั้งค่าไม่ถูกต้อง`, dv_err_10: (c) => `Device Manager รหัส ${c} — เริ่มทำงานไม่ได้`, dv_err_22: (c) => `Device Manager รหัส ${c} — ถูกปิดไว้`, dv_err_28: (c) => `Device Manager รหัส ${c} — ไม่ได้ลงไดรเวอร์`, dv_err_31: (c) => `Device Manager รหัส ${c} — ไดรเวอร์โหลดไม่ขึ้น`, dv_err_43: (c) => `Device Manager รหัส ${c} — อุปกรณ์แจ้งว่ามีปัญหา`, dv_err_x: (c) => `Device Manager รหัส ${c}`,
    pr_ready: "พร้อม", pr_PowerSave: "พร้อม (ประหยัดไฟ)", pr_Offline: "ออฟไลน์", pr_Error: "ผิดพลาด", pr_PaperJam: "กระดาษติด", pr_PaperOut: "กระดาษหมด", pr_NoToner: "หมึกหมด", pr_DoorOpen: "ฝาเปิดอยู่", pr_NotAvailable: "ใช้งานไม่ได้", pr_OutOfMemory: "หน่วยความจำเต็ม", pr_UserIntervention: "ต้องมีคนไปดูที่เครื่อง", pr_PaperProblem: "ปัญหากระดาษ", pr_ServerUnknown: "เครื่องที่แชร์ไม่ตอบ", pr_Paused: "หยุดชั่วคราว", pr_TonerLow: "หมึกใกล้หมด", pr_OutputBinFull: "ถาดรับกระดาษเต็ม", pr_ManualFeed: "รอป้อนกระดาษเอง",
    cls_Mouse: "เมาส์", cls_Keyboard: "คีย์บอร์ด", cls_HIDClass: "อุปกรณ์ HID", cls_DiskDrive: "แฟลชไดรฟ์ / ดิสก์", cls_WPD: "อุปกรณ์พกพา", cls_Image: "สแกนเนอร์ / กล้อง", cls_Camera: "กล้อง", cls_SmartCardReader: "เครื่องอ่านบัตร", cls_Printer: "ปริ้นเตอร์", cls_MEDIA: "อุปกรณ์เสียง", cls_Net: "การ์ดเครือข่าย", cls_Bluetooth: "Bluetooth", cls_Biometric: "สแกนลายนิ้วมือ", cls_Ports: "พอร์ตอนุกรม",
    dl_add_printer: (a) => `ปริ้นเตอร์ใหม่: ${a}`, dl_rem_printer: (a) => `ถอดปริ้นเตอร์: ${a}`, dl_add_monitor: (a) => `ต่อจอเพิ่ม: ${a}`, dl_rem_monitor: (a) => `ถอดจอ: ${a}`, dl_chg_monitor: (a, b) => `จอเปลี่ยน: ${a} → ${b}`, dl_bat: (a, b) => `สุขภาพแบตลดลง ${a}% → ${b}%`, dl_t_dev: "อุปกรณ์", dl_t_bat: "แบต",
    tk_devs: "อุปกรณ์ ณ ตอนแจ้ง",
    ai_title: "AI วิเคราะห์ใบงาน", ai_help: "ใบงานเข้าแล้ว AI สรุปสาเหตุที่น่าจะเป็น + ขั้นตอนแก้ให้ทันที · อ่านข้อมูลอย่างเดียว ไม่สั่งงานเครื่องลูกค้า", ai_model: "รุ่นโมเดล", ai_m_sonnet: "Claude Sonnet — คุ้มสุด (แนะนำ)", ai_m_opus: "Claude Opus — ละเอียดสุด แพงกว่า", ai_m_haiku: "Claude Haiku — เร็วและถูกสุด",
    ai_auto: "วิเคราะห์เองทุกใบงานที่ลูกค้าส่งมา (ใบที่สร้างเองกดวิเคราะห์ทีละใบ)", ai_shot: "ส่งภาพหน้าจอลูกค้าให้ AI ด้วย (แม่นขึ้น แต่ภาพจะถูกส่งไป Anthropic)", ai_use: (n, k) => `ใช้ไปเดือนนี้ ${n} ครั้ง · ประมาณ ${k}k tokens (ดูค่าใช้จ่ายจริงที่ console.anthropic.com)`,
    ai_privacy: "ข้อมูลที่ส่งไปวิเคราะห์: ข้อความลูกค้า ข้อมูลที่ระบบเก็บ อุปกรณ์ ประวัติซ่อม และบันทึกใบงานเก่าที่คล้ายกัน — ไม่ส่งรหัสผ่านหรือ key ใด ๆ · key เก็บในเครื่องนี้เท่านั้น", ai_getkey: "ขอ API key", ai_test: "ทดสอบ key", ai_test_ok: (m) => `ใช้งานได้ · ${m}`, ai_saved: "บันทึกการตั้งค่า AI แล้ว",
    ai_card: "AI วิเคราะห์", ai_setup_h: "ยังไม่ได้เปิดใช้", ai_setup: "ตั้งค่า AI", ai_busy: "กำลังวิเคราะห์… (ประมาณ 5–20 วินาที)", ai_none: "ยังไม่ได้วิเคราะห์ใบงานนี้", ai_run: "ให้ AI วิเคราะห์", ai_rerun: "วิเคราะห์ใหม่", ai_secs: (n) => `ใช้เวลา ${n} วิ`,
    ai_causes: "สาเหตุที่น่าจะเป็น", ai_steps: "ขั้นตอนแก้ที่แนะนำ", ai_caution: "ระวัง:", ai_c_hi: "น่าจะใช่มาก", ai_c_md: "เป็นไปได้", ai_c_lo: "น้อย", ai_disc: "AI อ่านข้อมูลอย่างเดียว ไม่สั่งงานเครื่องลูกค้า · อาจผิดได้ ตรวจก่อนทำ",
    ai_selffix: (b) => `ลองให้ลูกค้ากดปุ่ม “${b}” ในหน้าต่าง “แจ้งปัญหาคอม” ก่อน — อาจจบได้โดยไม่ต้องรีโมท`, fx_printer: "ปริ้นเตอร์ค้าง", fx_network: "เน็ตไม่ได้", fx_cleanup: "เครื่องช้า / ดิสก์เต็ม", fx_audio: "เสียงไม่ออก",
    cc_btn: "ให้ Claude แก้", cc_title: (id) => `ให้ Claude แก้ใบงาน ${id}`, cc_fix: "แก้เลย แล้วปิดใบงาน", cc_report: "ตรวจแล้วรายงานก่อน ค่อยแก้", cc_ai: "แนบผล AI วิเคราะห์", cc_copy: "คัดลอกอีกครั้ง", cc_copied: "คัดลอกแล้ว ✓ — วางในแชท Claude ได้เลย", cc_copyfail: "คัดลอกอัตโนมัติไม่ได้ — เลือกข้อความด้านบนแล้วกด Ctrl+C",
    cc_h1: "เปิดแชท Claude ที่ต่อกับเครื่องนี้ (โปรเจกต์ Remote Desktop) แล้ววางข้อความ", cc_h2: "Claude จะรีโมทผ่าน RustDesk ไปแก้ และถามก่อนทำสิ่งที่ย้อนกลับไม่ได้", cc_h3: "ถ้า RustDesk ถามรหัสผ่าน ต้องมีคนใส่ — ติ๊ก Remember password ไว้ครั้งเดียว",
    cc_l_job: (id, t) => `งาน: แก้ใบงาน ${id} “${t}”`, cc_l_pc: (n, ip, g, u, s) => `เครื่อง: ${n} (VPN ${ip}) · ${g} · ผู้ใช้ ${u} · ตอนนี้ ${s}`, cc_l_contact: (c) => `ติดต่อหน้างาน: ${c}`, cc_l_text: (x) => `ลูกค้าเขียน: ${x}`, cc_l_diag: (h) => `ข้อมูล ณ ตอนแจ้ง (${h})`, cc_l_inv: (x) => `เครื่อง: ${x}`,
    cc_l_ai: "AI วิเคราะห์ไว้:", cc_l_self: (b) => `AI แนะนำปุ่มแก้เองฝั่งลูกค้า: ${b}`, cc_l_sim: (id, t, x) => `เคยเจอคล้ายกัน: ${id} “${t}” — แก้โดย: ${x}`, cc_l_log: "บันทึกที่ทำไปแล้ว:",
    cc_l_how: "วิธีทำงาน", cc_l_h1: (n) => `1. เปิด RemoteDesk กด “รีโมท” เครื่อง ${n} แล้วแก้ใน RustDesk`, cc_l_h2f: "2. แก้จนใช้งานได้ ถามก่อนทำสิ่งที่ย้อนกลับไม่ได้ (ลบไฟล์ ถอนโปรแกรม รีสตาร์ท)", cc_l_h2r: "2. ตรวจหาสาเหตุแล้วรายงานก่อน ยังไม่ต้องแก้", cc_l_h3: "3. ระหว่างทำ ลูกค้าเห็นหน้าจอ อย่าเปิดดูไฟล์ส่วนตัวเกินจำเป็น", cc_l_h4: (id) => `4. เสร็จแล้วบันทึกงานในใบงาน ${id} (by: claude) ลงประวัติซ่อม แล้วตั้งสถานะให้เหมาะสม`,
    by_claude: "Claude แก้",
    nav_overview: "ภาพรวม", ov_search: "ค้นหาเครื่อง ชื่อ / IP / ผู้ใช้ / SN", ov_all: "เครื่องทั้งหมด", ov_all_h: "แบ่งตามไซต์ · เครื่องที่ต้องดูแลขึ้นก่อน", ov_user: "ผู้ใช้ / รุ่น", ov_seen: "เห็นล่าสุด", h_status: "สถานะ",
    ov_sub: (d, tm) => `${d} · อัปเดตล่าสุด ${tm}`, ds_status: "สถานะเครื่อง", ds_usable: "ใช้งานได้ตอนนี้", ds_ok: "ออนไลน์ ปกติ", ds_warn: "ออนไลน์ ต้องดูแล", ds_off: "ออฟไลน์", ds_ok_s: "ปกติ", ds_nopc: "ยังไม่มีเครื่อง",
    ds_issues: "ปัญหาที่พบ", ds_all_pc: "ทุกเครื่อง", is_eos: "Windows หมดอายุ / ใกล้หมด", is_crack: "พบตัวแคร็ก", is_patch: "ไม่อัปเดต Windows 45+ วัน", is_av: "แอนตี้ไวรัสปิด", is_disk: "ดิสก์ใกล้เต็ม / ผิดปกติ", is_off: "ขาดการเชื่อมต่อ 7 วันขึ้นไป", is_pr: "ปริ้นเตอร์ไม่พร้อม", is_rtool: "มีโปรแกรมรีโมทใหม่",
    ds_remote: "การรีโมท 14 วันล่าสุด", ds_rm_h: "ชี้ที่แท่งเพื่อดูรายละเอียด", ds_rm_sum: (m, n) => `ครั้ง · รวม ${m} นาที · วันนี้ ${n} ครั้ง`, ds_rm_tip: (d, n, m) => `วันที่ ${d} · ${n} ครั้ง · ${m} นาที`,
    ds_nodata: "ยังไม่มีข้อมูล", ds_pr: "ปริ้นเตอร์", ds_pr_ok: "ตัวพร้อมใช้", ds_pr_bad: (n) => `ไม่พร้อม ${n} ตัว — ดูในแท็บอุปกรณ์ของเครื่องนั้น`, ds_dev_wait: "ยังไม่มีเครื่องส่งข้อมูลอุปกรณ์", ds_bat: "แบตโน้ตบุ๊ก", ds_bat_avg: (n) => `สุขภาพแบตเฉลี่ย · ${n} เครื่อง`, ds_bat_weak: (n) => `ควรเปลี่ยนแบต ${n} เครื่อง (ต่ำกว่า 60%)`,
    req_t: "ลูกค้าแจ้งปัญหา", req_h: "จากปุ่ม “แจ้งปัญหาคอม”", req_none: "ไม่มีเรื่องค้าง", req_none_h: "ลูกค้ากดแจ้งจากเครื่องแล้วจะขึ้นที่นี่ พร้อมผล AI", req_done: "แก้แล้ว", req_closed: "แก้แล้ว", req_fix: "กดแก้เองไม่หาย", req_self: (b) => `ให้ลูกค้ากด “${b}”`, req_detail: "รายละเอียดเรื่องที่แจ้ง",
    rc_sub: (n, m) => `วันนี้ ${n} ครั้ง · ${m} นาที`, rc_min: (m) => `รวม ${m} นาที`, rc_add: "+ บันทึก", hist_all: "ดูประวัติทั้งหมด",
    f_group: "กลุ่ม", f_setup: "ยังไม่ลงตัวใหม่", bulk_n: (n) => `เลือก ${n} เครื่อง`, bulk_to: "ย้ายไปกลุ่ม…", bulk_move: "ย้าย", g_moved: (n, g) => `ย้าย ${n} เครื่องไป “${g}” แล้ว`,
    ds_disk: "ดิสก์ใกล้เต็ม", ds_disk_h: "ไดรฟ์ C: เหลือน้อยสุด", ds_free: (g, p) => `เหลือ ${g} GB (${p}%)`, ds_up: "รีสตาร์ท / อัปเดต Windows", ds_up_h: "นานสุดขึ้นก่อน", ds_boot: (n) => `เปิดค้าง ${n} วัน`, ds_patch: (n) => `อัปเดต ${n} วันก่อน`, ds_patch_na: "ไม่ทราบวันอัปเดต",
    w_actwin: "Windows ยังไม่ Activate", w_actoff: "Office ยังไม่ Activate", is_actwin: "Windows ยังไม่ Activate", is_actoff: "Office ยังไม่ Activate",
    s_actwin: "Activate Windows", s_actoff: "Activate Office", act_ok: "Activate แล้ว ✓", act_no: "ยังไม่ Activate", act_unk: "ไม่ทราบ",
    acto_ok: "Activate แล้ว ✓", acto_hook: "Activate แล้ว (ตามที่ Office แสดง · สิทธิ์ใน Windows ยังไม่ Activate)", acto_no: "ยังไม่ Activate", acto_m365: "Microsoft 365 (สมัครสมาชิก)", acto_unk: "ไม่ทราบ", acto_none: "ไม่มี Office",
    ds_act: "การ Activate", ds_act_h: "แถบแดง = ยังไม่ Activate", ds_act_win: (a, n) => `Windows ${a}/${n} เครื่อง`, ds_act_off: (a, n) => `Office ${a}/${n} เครื่อง`, ds_act_bad: (w, o) => `ยังไม่ Activate: Windows ${w} · Office ${o}`, ds_act_ok: "ทุกเครื่อง Activate แล้ว",
    g_addpc: "เพิ่มเครื่องเข้ากลุ่ม", g_addpc_t: (g) => `เพิ่มเครื่องเข้า “${g}”`, g_addpc_none: "ทุกเครื่องอยู่ในกลุ่มนี้แล้ว", g_addpc_go: (n) => `เพิ่ม ${n} เครื่อง`, g_addpc_pick: "เลือกเครื่องที่จะเพิ่ม", g_addpc_q: "ค้นหาเครื่อง",
    w_actexp: (a, n) => n > 0 ? `${a} Activate จะหมดใน ${n} วัน` : `${a} Activate หมดอายุแล้ว`, is_actexp: "Activate ใกล้หมดอายุ (≤30 วัน)", act_left: (n) => `เหลือ ${n} วัน`, act_perm: "ถาวร", act_grace: (n) => `ช่วงทดลองเหลือ ${n} วัน`, ds_act_exp: (n) => `ใกล้หมดอายุ ${n} เครื่อง (30 วันหรือน้อยกว่า)`,
    n_pc: (n) => `${n} เครื่อง`, ds_pr_bad2: (n) => `ไม่พร้อม ${n} ตัว — ดูว่าเครื่องไหน`, ds_pr_all: "ดูปริ้นเตอร์ทุกเครื่อง",
    apps_n: (n) => `${n} โปรแกรม`, apps_t: (n) => `โปรแกรมที่ติดตั้ง · ${n}`, apps_q: "ค้นหาโปรแกรม / ผู้ผลิต", apps_h_name: "โปรแกรม", apps_h_ver: "เวอร์ชัน", apps_h_pub: "ผู้ผลิต", apps_h_date: "วันที่ติดตั้ง", apps_h_size: "ขนาด", apps_new: "เพิ่งลง", apps_rt: "โปรแกรมรีโมท",
    apps_s_name: "ชื่อ", apps_s_new: "ลงล่าสุด", apps_s_size: "ขนาด", apps_csv: "ส่งออก CSV", apps_note: "รายการจาก Windows (โปรแกรมที่ลงให้ทุกผู้ใช้) · เวอร์ชัน/ผู้ผลิต/วันที่ จะมาเมื่อเครื่องลูกลงตัวติดตั้งรุ่นใหม่",
    nav_today: "งานวันนี้", nav_tickets: "ใบงาน", nav_fleet: "เครื่องทั้งหมด", hi_m: "สวัสดีตอนเช้า", hi_a: "สวัสดีตอนบ่าย", hi_e: "สวัสดีตอนเย็น",
    today_sub: (d, n) => n ? `${d} · มี ${n} เรื่องที่ควรดูก่อนลูกค้าโทรมา` : `${d} · ไม่มีเรื่องค้าง`, k_tk: "ใบงานค้าง", k_tk_s: (n) => `${n} เรื่องใหม่ยังไม่รับ`, k_dev_s: "เครื่องมีป้ายเตือน", k_work: "งานวันนี้", k_work_s: (m) => `รวม ${m} นาที`,
    q_title: "ต้องดูแล", q_sort: "ใบงานก่อน แล้วเรียงตามความเร่งด่วน", q_empty: "ไม่มีอะไรค้าง เยี่ยม!", sites_t: "ลูกค้า / ไซต์", sites_h: "สุขภาพเครื่อง", recent_t: "รีโมทล่าสุด", ov_todo: "ต้องดูแล", ov_todo_h: "เรียงจากเรื่องหนักก่อน · กดแถวดูข้อมูลเครื่อง", ov_all_c: "ทั้งหมด", ov_none: "ไม่มีเครื่องที่ต้องดูแล", ov_online: "ออนไลน์", set_tabs: { inst_title: "ตัวติดตั้ง", om_title: "เครือข่าย Omada", rj_title: "Ruijie", ai_title: "AI วิเคราะห์", mob_title: "ดูบนมือถือ", bk_title: "สำรองค่า", line_title: "LINE" }, w_more: (n) => `+${n} ดูทั้งหมด`, w_less: "ย่อ", ov_todo_sub: (on, off) => `ออนไลน์ ${on} · ออฟไลน์ ${off} · หนักก่อน · กดแถวดูข้อมูลเครื่อง`, ov_none_f: "ไม่มีเครื่องที่มีปัญหานี้", ov_open: "ดูข้อมูลเครื่อง", ov_more: (n) => `+${n}`, ovc: { eos: "Windows หมดอายุ", actwin: "Windows ไม่ Activate", actoff: "Office ไม่ Activate", actexp: "Activate ใกล้หมด", crack: "ตัวแคร็ก", patch: "ไม่อัปเดต 45+ วัน", pupd: "ค้างอัปเดต", av: "แอนตี้ไวรัสปิด", disk: "ดิสก์", off: "ขาดการเชื่อมต่อ", printer: "ปริ้นเตอร์", rtool: "รีโมทใหม่" }, st_usable: "ใช้งานได้ตอนนี้", st_of: (n) => `/${n} เครื่อง`, st_warn: "ออนไลน์ ต้องดูแล", st_off: "ออฟไลน์", st_off30: (n) => n ? `${n} เครื่องหายเกิน 30 วัน` : "ไม่มีเครื่องหายเกิน 30 วัน", st_net: "เครือข่ายหลุด", st_net_ok: "เครือข่ายปกติ", st_net_none: "ยังไม่ได้ตั้งค่า Omada", st_rm: "รีโมทวันนี้", st_rm_d: (m, n) => `รวม ${m} นาที` + (n ? ` · ยังไม่บันทึก ${n} งาน` : ""), st_none: "ไม่มี", ov_site: "ไซต์", ov_probs: "ปัญหาทั้งหมด", ov_n_probs: (n) => `${n} เรื่อง`, today_s: "วันนี้",
    no_contact: "ยังไม่ได้ใส่ผู้ติดต่อ", no_sites: "ยังไม่มีกลุ่ม/ไซต์", no_note: "ยังไม่ได้บันทึกงาน", no_work: "วันนี้ยังไม่ได้รีโมท", open: "เปิด", view: "ดู", to_tk: "สร้างใบงานจากป้ายนี้",
    st_new: "รับเรื่อง", st_doing: "กำลังทำ", st_wait: "รอลูกค้า", st_done: "เสร็จ", tf_open: "ยังไม่เสร็จ", tf_new: "รับเรื่อง", tf_doing: "กำลังทำ", tf_wait: "รอลูกค้า", tf_done: "เสร็จแล้ว", min: "นาที",
    tk_new: "เปิดใบงาน", tk_sub: "โทร · ปุ่มแจ้งปัญหาบนเครื่องลูกค้า · ปุ่มแก้เอง · ป้ายเตือน รวมไว้ที่เดียว", tk_none: "ไม่มีใบงานในหมวดนี้", tk_pick: "เลือกใบงานทางซ้าย",
    src_help: "ส่งจากเครื่องลูกค้า", src_fix: "ลูกค้ากดแก้เอง", src_phone: "รับเรื่องทางโทรศัพท์", src_alert: "จากป้ายเตือน", src_line: "จาก LINE",
    tk_remote: "รีโมทเข้าเครื่องนี้", tk_dev: "ข้อมูลเครื่อง", tk_time: (m) => `ใช้เวลาไปแล้ว ${m} นาที`, tk_cust: "ลูกค้าเขียนมา", tk_detail: "รายละเอียด", tk_diag: "ข้อมูลที่ระบบเก็บตอนลูกค้ากดส่ง",
    free_pct: (n) => `ว่าง ${n}%`, ram_used: "RAM ใช้อยู่", net_t: "เน็ต / DNS", net_ok: "ปกติ", net_down: "ออกเน็ตไม่ได้", dns_down: "DNS ใช้ไม่ได้", n_times: (n) => `${n} ครั้ง`, crash_1h: "โปรแกรมพัง 1 ชม.",
    pq_stuck: (s) => `มีงานค้างในคิวปริ้น: ${s}`, tk_sim: (d, n) => `เคยเจอแบบนี้: ${d} ${n} —`, tk_shot: "ภาพหน้าจอที่ลูกค้าแนบ", tk_log: "บันทึกการทำงาน", tk_note_ph: "เพิ่มบันทึก เช่น โทรคุยกับลูกค้าแล้ว",
    tk_f_dev: "เครื่อง", tk_nodev: "— ยังไม่ระบุเครื่อง —", tk_f_title: "เรื่อง", tk_f_title_ph: "เช่น ปริ้นเตอร์หน้าร้านไม่ออก", tk_f_contact: "ผู้แจ้ง / เบอร์", tk_f_contact_ph: "เช่น คุณเอ 08x-xxx-xxxx", tk_f_text: "รายละเอียด", tk_create: "เปิดใบงาน", tk_made: (id) => `เปิดใบงาน ${id} แล้ว`,
    w_crack: (c) => `พบตัวแคร็ก: ${c}`, w_av: "แอนตี้ไวรัสปิดอยู่", w_smart: (h) => `ดิสก์ผิดปกติ (${h})`, w_patch: (n) => `ไม่ได้อัปเดต Windows ${n} วัน`, w_rtool: (a) => `ติดตั้งโปรแกรมรีโมทใหม่: ${a}`,
    s_sec: "ความปลอดภัย", s_av: "แอนตี้ไวรัส", s_patch: "อัปเดตล่าสุด", s_disk_h: "สุขภาพดิสก์", s_apps: "โปรแกรมที่ติดตั้ง", s_chg: "เปลี่ยนแปลงล่าสุด", s_err: "error 24 ชม.",
    upd_btn: (v) => `มีเวอร์ชันใหม่ v${v} — อัปเดต`, upd_confirm: (v) => `กดอีกครั้ง อัปเดต v${v}`, upd_doing: "กำลังดาวน์โหลดและตรวจไฟล์…",
    upd_done: "อัปเดตแล้ว — หน้าต่างเวอร์ชันใหม่จะเปิดเองในไม่กี่วินาที ปิดหน้าต่างนี้ได้เลย",
    tools: "เครื่องมือ", tools_lead: "ทุกอย่างกางให้เห็นหมด ไม่ต้องกดเปิดเมนูแล้วไล่หา", set_lead: "แยกเป็นหมวดด้านซ้าย เนื้อหาเต็มความกว้าง", lang: "ภาษา", quit: "ปิดโปรแกรม", quit2: "กดอีกครั้งเพื่อปิด", bye: "ปิดโปรแกรมแล้ว — ปิดหน้าต่างนี้ได้เลย",
    exp_assets: "ส่งออกรายการเครื่อง (Excel)", exp_done: (n) => `ส่งออก ${n} เครื่องแล้ว (โฟลเดอร์ดาวน์โหลด)`, e_upd: "ข้อมูลระบบ ณ",
    inbox_help: "ไฟล์ที่เครื่องอื่นส่งมาผ่าน VPN จะรออยู่ที่นี่ กดรับแล้วไฟล์จะไปอยู่ใน Downloads\\RemoteDesk",
    wl_title: (n) => `บันทึกงานซ่อม · ${n}`, wl_ph: "แก้อะไรไปบ้าง เช่น ลบ ohook ที่ทำ Office เด้ง, อัปเดตไดรเวอร์ปริ้นเตอร์", wl_help: "เก็บไว้ในประวัติรีโมทของเครื่องนี้ · Ctrl+Enter บันทึก", wl_saved: "บันทึกงานแล้ว", wl_col: "บันทึกงาน",
    v_cards: "การ์ด", v_table: "ตาราง", s_all: "ทั้งหมด", online_t: "ออนไลน์", offline_t: "ออฟไลน์", need_t: "ต้องดูแล", w_setup_s: "ยังไม่ลงตัวใหม่",
    tab_ov: "ภาพรวม", tab_sys: "ข้อมูลระบบ", tab_hist: "ประวัติซ่อม", i_conn: "การเชื่อมต่อ", note_t: "โน้ต", note_none: "ยังไม่มีโน้ต — กดแก้ชื่อ/กลุ่มเพื่อเพิ่ม",
    s_hw: "ฮาร์ดแวร์", s_net: "ผู้ใช้และเครือข่าย", s_edition: "รุ่น", s_ver: "เวอร์ชัน", s_arch: "สถาปัตยกรรม", i_sys_none_t: "ยังไม่มีข้อมูลระบบ", i_sys_na: "ข้อมูลระบบรองรับเฉพาะเครื่อง Windows",
    w_setup: "ยังไม่ได้ลงตัวใหม่ — กดเพื่อติดตั้ง", push_new: "ติดตั้งตัวใหม่บนเครื่องนี้", push_upd: "ติดตั้งซ้ำ / อัปเดต", push_again: "ส่งอีกครั้ง", push_sending: "กำลังส่ง…",
    push_help: "ส่งไฟล์ติดตั้งไปที่เครื่องนี้ แล้วเปิดหน้าจอรีโมทให้", push_off: "เครื่องต้องออนไลน์ก่อน",
    push_done: "ลิงก์พร้อมแล้ว (คัดลอกให้แล้ว) และกำลังเปิดหน้าจอรีโมท<br><b>ในหน้าจอรีโมท:</b> เปิดเบราว์เซอร์ → วางลิงก์ (Ctrl+V) ในช่องที่อยู่ → Enter → เปิดไฟล์ <b>RemoteDesk-Setup.exe</b> → กด <b>Yes</b><br>ลิงก์ใช้ได้ครั้งเดียว หมดอายุใน 15 นาที · ติดตั้งเสร็จ ข้อมูลระบบจะขึ้นที่นี่ภายใน 1–2 นาที",
    push_done_norc: "ลิงก์พร้อมแล้ว (คัดลอกให้แล้ว) แต่เปิด RustDesk ไม่ได้ — กดปุ่มรีโมทเอง แล้วในหน้าจอรีโมท เปิดเบราว์เซอร์ → วางลิงก์ → เปิดไฟล์ <b>RemoteDesk-Setup.exe</b> → <b>Yes</b>",
    push_copy: "คัดลอกลิงก์",
    i_warn: "ต้องดูแล", w_off: (n) => `ออฟไลน์ ${n} วัน`, w_disk: (p, f) => `ไดรฟ์ C: เหลือ ${p}% (${f} GB)`, w_boot: (n) => `ไม่ได้รีสตาร์ต ${n} วัน`,
    w_w10: "Windows 10 หมดอัปเดตแล้ว (ต่อได้ถ้าลง ESU)", w_eos: (v) => `Windows ${v} หมดอัปเดตแล้ว`, w_eos_soon: (v, n) => `Windows ${v} หมดอัปเดตใน ${n} วัน`,
    i_device: "เครื่อง", i_status: "สถานะ", i_os: "ระบบ", i_link: "การเชื่อมต่อ", i_site: "ไซต์งาน", i_hist: "รีโมทล่าสุด",
    i_hist_n: (n) => `รีโมทเครื่องนี้ทั้งหมด ${n} ครั้ง`, i_hist_none: "ยังไม่เคยรีโมทเครื่องนี้", i_sys: "ข้อมูลระบบ",
    i_sys_none: "กดปุ่ม \"ติดตั้งตัวใหม่บนเครื่องนี้\" ด้านล่าง แล้วข้อมูลจะส่งมาเองและอัปเดตทุก 30 นาที",
    s_model: "ยี่ห้อ / รุ่น", s_user: "ผู้ใช้ที่ล็อกอิน", s_nouser: "ไม่มีคนล็อกอิน", s_disk: "ไดรฟ์ C:", s_disk_v: (f, a) => `ว่าง ${f} / ${a} GB`, s_boot: "เปิดเครื่องล่าสุด", s_host: "ชื่อคอมพิวเตอร์",
    s_upd: (d) => `ข้อมูล ณ ${d} · อัปเดตเองทุก 30 นาที และตอนมีคนล็อกอิน`, recv_auto: (n, d) => `ได้รับไฟล์ ${n} ไฟล์ → ${d}`,
    copied: "คัดลอกแล้ว", pw_ask: "ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัว):", pw_set: "ตั้งรหัสผ่านแล้ว",
  },
  en: {
    vpn: "VPN", security: "Security", this_node: "This computer",
    st_ready: "Ready · LAN + VPN", st_lan: "Ready on LAN only", st_login: "Tailscale sign-in needed", st_nord: "RustDesk missing", st_nots: "Tailscale missing",
    hint_login: "Not signed in to Tailscale", hint_off: "VPN is off — other sites can't reach this computer", hint_nord: "RustDesk is not installed", hint_nots: "Tailscale is not installed",
    do_login: "Sign in", do_on: "Turn on VPN", do_install: "Download",
    link_on: "tunnel up", link_off: "tunnel down", link_login: "login required", link_none: "no tailscale",
    f_name: "Computer", f_lan: "LAN", f_vpn: "VPN", f_id: "RustDesk ID", f_pw: "Password",
    pw_note: "Permanent RustDesk password for unattended access. Setting it needs the app opened as administrator.",
    scan_mobile: "Scan with phone",
    devices: "Devices", n_dev: (o, a) => `${o} online · ${a} total`,
    search: "Search name / IP / user / model / SN", remote: "Remote", file: "Send file", online: "online", offline: "offline",
    no_peers: "No other devices yet — install Tailscale at the site and sign in with the same account",
    no_match: "No matching device", no_peers_short: "No other devices yet",
    manual: "Connect by IP / RustDesk ID", manual_ph: "100.x.x.x or 123456789", connect: "Connect",
    manual_note: "IP connections work once the target has Enable direct IP access on in RustDesk",
    inbox: "Inbox", recv_btn: "Receive", open_folder: "Open folder", no_files: "No files waiting",
    send_to: "Send to", drop: "Drop files here or click to choose", send_btn: "Send", sending: "Sending…", cancel: "Cancel",
    sent_ok: "Sent", pick: "Choose files first", opening: "Opening RustDesk → ",
    sec_title: "Security & setup",
    sec_ts: "Encrypted VPN connection", sec_ts_d: "Tailscale encrypts every link; only devices in your account can see each other",
    sec_rd: "RustDesk installed", sec_rd_d: "Screen control for Windows / Mac / Linux",
    sec_pw: "Permanent password set", sec_pw_d: "At least 8 characters, kept private",
    sec_direct: "Enable Direct IP access in RustDesk", sec_direct_d: "Settings → Security → Enable direct IP access (once on every target)",
    open_rd: "Open RustDesk",
    sec_shield: "Block incoming (Shields Up)", sec_shield_d: "Others can't connect in; this computer can still connect out",
    setup: "First-time setup (every computer)",
    st1: "Install Tailscale:", st2: "Sign in to Tailscale with the same account everywhere (VPN switch above)",
    st3: "Install RustDesk:", st4: "In RustDesk turn on Enable direct IP access, then press ↻ in the password row",
    st5: "Manage devices at", login_opened: "Sign-in page opened in your browser",
    edit_title: "Name & group", orig_name: "Original", disp_name: "Display name", group: "Group (site)", group_ph: "e.g. Amata site, Head office",
    reset: "Use original", save: "Save", all: "All", ungrouped: "Ungrouped", n_grp: (o, a) => `${o}/${a} online`, edit: "Rename / group", saved: "Saved",
    note: "Note (contact, past fixes)", note_ph: "e.g. Khun A 08x-xxx-xxxx · printer driver replaced 12/12",
    test: "Test", direct: "direct", relay: "relay", no_reply: "no reply", seen: "Last seen", ago_m: (n) => `${n} min ago`, ago_h: (n) => `${n} h ago`, ago_d: (n) => `${n} d ago`,
    bell_on: "LINE alert on offline/online: on", bell_off: "LINE alert on offline/online: off", need_line: "Add your LINE token in Settings first",
    settings: "Settings", line_title: "LINE alerts",
    line_help: "Uses a LINE Official Account bot (Messaging API). Enter its Channel access token and the recipient ID, then press the bell on devices to watch",
    line_to: "Recipient ID (userId or groupId)", line_test: "Send test", line_ok: "Test message sent — check LINE",
    line_bg: "With at least one device watched, the app keeps running in the background after the window closes (checks every minute)",
    go_more: "Shortcuts", go_screen: "Remote (control screen)", go_file: "Send/receive files (RustDesk)", go_cp_ip: "Copy VPN IP", go_cp_id: "Copy RustDesk ID", go_noid: "No ID yet — reinstall the setup on this PC", go_ping: "Check (ping)",
    go_cp_ip_ok: (v) => `Copied IP ${v}`, go_cp_id_ok: (v) => `Copied RustDesk ID ${v}`, go_pinging: (n) => `Checking ${n}…`, go_ping_ok: (n, ms) => `${n} replied in ${ms} ms`, go_ping_bad: (n) => `${n} did not reply`,
    go_file_open: "Opening file transfer: ", go_last: "Last remote", go_last_tip: "Remote the last PC again (Ctrl+R)",
    drill_none: "No devices in this list",
    mg_tag: (n) => `Reinstalled · ${n} old IP`, mg_title: "Previous IPs (merged into this PC)", mg_help: "Tailscale was reinstalled and got a new IP — merged because the PC name matches. Split if wrong",
    mg_seen: (a) => `last seen ${a}`, mg_cnt: (r, h) => `repairs ${r} · remotes ${h}`, mg_split: "Split", mg_split2: "Click again to split", mg_split_ok: "Split",
    mg_ban: (n) => `Merged ${n} reinstalled PC(s)`, mg_ban2: (n) => `(${n} old IPs hidden)`, mg_del: "Delete old nodes in Tailscale",
    nav_net: "Network", net_open: "Open Omada", rj_title: "Ruijie Cloud network monitor", om_title: "Omada network monitor", om_help: "Sign in with the TP-Link ID you use for Omada · read-only, changes nothing in Omada · password stays on your PCs (synced to your admin PCs) · accounts with 2-step verification are not supported",
    om_email: "TP-Link ID email", om_pw: "TP-Link ID password", om_pw_keep: "(saved — leave blank to keep)", om_ctrl: "Controller address", om_save: "Save & connect", om_clear: "Remove connection", om_saving: "Connecting…",
    om_ok: (n, a) => `Connected · ${n} site(s) · updated ${a}`, om_err: (e) => `Could not connect: ${e}`, om_none: "Omada not connected", om_cleared: "Omada connection removed",
    net_setup: "Omada not connected — go to Settings → Omada network monitor", net_k_dev: "Devices online", net_k_cli: "Clients", net_k_sw: "Switches", net_k_ap: "APs", net_k_upd: "Last update",
    nd_down: (n) => `${n} down`, net_ok: "OK", net_topo: "Topology", net_list: "Devices", net_clients: (n) => `${n} clients`, net_off_since: (a) => `down ${a}`, net_up: (u) => `up ${u}`,
    net_ban: (n, names) => `${n} network device(s) down · ${names}`, net_go: "View network", net_err_old: (e) => `Latest refresh failed (${e}) — showing last data`, net_cpu: "CPU", net_mem: "RAM", net_fw: "Firmware", net_upg: "Firmware update available",
    inst_title: "Customer installer",
    inst_help: "Builds one RemoteDesk-Setup.exe: installs Tailscale and joins your network, installs RustDesk, sets the password and turns on Direct IP. Reuse it on every PC — double-click and approve UAC",
    inst_pw: "RustDesk password for the customer PC (8+ characters)", inst_getkey: "Create auth key", inst_make: "Build installer",
    inst_done: (d) => `<b>RemoteDesk-Setup.exe</b> saved to <b>${d}</b> — copy it to any PC, double-click and approve. It holds the auth key and password; don't share it in chats and delete it after setup`,
    theme_dark: "Switch to dark theme", theme_light: "Switch to light theme",
    groups: "Groups / sites", new_group: "New group", g_name: "Group name", g_parent: "Inside", g_noparent: "— Top level —", g_color: "Color",
    g_address: "Site address", g_contact: "Contact", g_phone: "Phone", g_delete: "Delete group", g_delete_confirm: "Click again to delete",
    g_edit: "Edit group", g_addsub: "Subgroup", g_noinfo: "No address/contact yet — edit the group to add", moved_to: (n) => `Moved to ${n}`, g_moved: (n) => `Moved ${n}`, g_drag: "Drag to move group", drop_root: "Drop here to make it a top-level group",
    none_group: "— No group —", g_deleted: "Group deleted (its devices moved to the parent)", drag_hint: "Drag a device card onto a group on the left to move it",
    inst_saved: "Key and password are remembered — just build. Type over them to change",
    history: "History", hist_search: "Search device / group", h_when: "When", h_device: "Device", h_group: "Group", h_via: "Via", h_dur: "About",
    via_vpn: "VPN (IP)", via_id: "RustDesk ID", dur_na: "—", dur_run: "In session…", dur_fail: "No activity", n_hist: (n) => `${n} sessions`,
    hist_empty: "No history yet — every remote session you start is logged here", hist_csv: "Export Excel (CSV)", hist_clear: "Clear history", hist_clear2: "Click again to clear all", hist_cleared: "History cleared",
    hist_note: "Duration is estimated from VPN traffic to that device; RustDesk ID sessions can't be measured · closing the app mid-session stops the measurement",
    bk_title: "Backup / move settings", bk_help: "Export groups, device names, notes and alert list to a file for backup or another admin computer (Auth key, passwords and LINE token are not included)",
    bk_export: "Export backup", bk_import: "Import backup", bk_saved: "Backup saved (Downloads folder)",
    bk_confirm: (g, l, d) => `This file has <b>${g}</b> groups · <b>${l}</b> devices (backed up ${d})<br>Importing <b>replaces</b> all current groups, device names and notes`,
    bk_do: "Replace with this file", bk_done: (g, l) => `Imported: ${g} groups · ${l} devices`, bk_bad: "Can't read file — it must be a .json exported from RemoteDesk",
    mob_title: "View on phone", mob_help: "See devices, status, warnings and system info from your phone over the VPN (view-only) · When on, the app keeps running in the background and starts with Windows",
    mob_s1: "Install Tailscale on your phone and sign in with the same account", mob_s2: "Turn Tailscale on in the phone (Connected)", mob_s3: "Scan this QR with the phone camera, then “Add to Home Screen”",
    mob_copy: "Copy link", mob_rotate: "New link", mob_rotate2: "Click again — the old link stops working", mob_rotated: "New link created — scan the new QR on your phone",
    mob_note: "The link contains a secret; anyone on the same VPN with it can view the data. Don't share it — make a new link if it leaks", mob_on: "Phone view on", mob_off: "Phone view off",
    rp_s_n: "Jobs", rp_s_t: "Remote time", rp_s_p: "Parts replaced", rp_s_l: "Last repair", hr: "h", rp_add_btn: "Log a repair", bk_export_s: "Export",
    rpf_all: "All", rpf_sw: "Software", rpf_part: "Hardware / parts", rpf_site: "On-site", rpf_self: "Customer self-fix",
    rw_remote: "Remote", rw_site: "On-site", rw_shop: "Brought to shop", rk_sw: "Software / Windows", rk_part: "Part replaced", rk_app: "Program install", rk_virus: "Virus / crack removal", rk_net: "Printer / network", rk_other: "Other",
    rp_f_when: "Date", rp_f_where: "Where", rp_f_kind: "Type", rp_f_text: "What was fixed", rp_f_text_ph: "e.g. replaced HDD with SSD + migrated data", rp_f_part: "Part / model", rp_f_part_ph: "e.g. Kingston NV2 512GB (optional)",
    rp_f_tk: "Link to ticket", rp_f_tk_none: "— none —", rp_saved: "Repair logged", rp_del: "Delete", rp_del2: "Click again to delete", rp_edit: "Edit", rp_edited: "Edited", rp_before: "Before:", rp_saved2: "Saved", sc_title: "Run script", sc_lib: "Script library", sc_new: "New", sc_name: "Name", sc_as: "· runs as SYSTEM · max 45 min", sc_targets: "Target PCs", sc_find: "Find PC", sc_all: "Select all shown", sc_none: "Clear", sc_save: "Save to library", sc_run: (n) => `Run on ${n} PC(s)`, sc_run0: "Pick PCs first", sc_hist: "Run history", sc_hist_h: "Status refreshes every 5 s", sc_empty_lib: "No saved scripts yet", sc_empty_jobs: "Nothing run yet", sc_sent: (n) => `Sent to ${n} PC(s)`, sc_saved: "Script saved", sc_need: "Enter a script first", sc_need_name: "Name it before saving", sc_st: { wait: "Waiting (PC offline)", run: "Running", ok: "Finished", fail: "Failed", exp: "Not run" }, sc_cancel: "Cancel pending", sc_retry: "Retry push", sc_retrying: "Pushing again…", sc_reuse: "Use this script again", sc_noout: "(no output)", sc_nowin: "No Windows PCs", sc_code: (c) => `exit ${c}`, sc_by: (b) => `from ${b}`, sc_confirm: (n) => `Confirm · run on ${n}`, sc_danger: (k) => `⚠ Dangerous command found: ${k} — double-check before running`, sc_copy: "Copy output", sc_copied: "Copied", sc_trunc: "· output truncated, showing the tail", sc_grp: "By group:", sc_rerun_fail: "Re-run failed only", sc_nofail: "No failed PCs", sc_tab_run: "Write & run", sc_tab_hist: "History", sc_step1: "Write script", sc_step2: "Pick PCs", sc_next: "Next: pick PCs →", sc_back: "← Back to editor", sc_tab_preset: "Presets", af_title: "Find software (all PCs)", af_q: "Type an app name, e.g. Chrome, Office", af_n: (a, p) => `${a} apps · ${p} PCs`, af_pcs: (n) => `${n} PCs`, af_none: "No software matches", af_note: "From the installed-software list each PC reports · click an app to see which PCs have it", af_type: "Type an app name to search", af_ver: "version", sc_p_hint: "Pick a command, then choose the PCs", sc_cat_upd: "Updates", sc_cat_app: "Software", sc_cat_sys: "System", sc_cat_chk: "Check", sc_f_all: "All", sc_f_on: "Online", sc_f_off: "Offline", sc_c_pc: "PC", sc_c_grp: "Group", sc_c_ip: "VPN IP", sc_c_st: "Status", sc_c_win: "Windows", sc_c_code: "Exit", sc_c_when: "Time", sc_c_out: "Output", sc_ok_h: "Finished = the script ran without returning an error code · check the output to confirm it actually worked", sc_sel_n: (n, m) => `${n} of ${m} selected`, sc_cap: (n) => `Showing first ${n} rows — search or filter to narrow`, sc_src_show: "Show script", sc_src_hide: "Hide script", sc_prog: (ok, f, w) => `${ok} ok · ${f} failed · ${w} pending`, sc_view: "Output", sc_nofilter: "No PC in this status", sc_c_cli: "Client", sc_cli_no: "Unsupported", sc_cli_old: "Old", sc_cli_none: "No agent", sc_upderr: (e) => `Self-update failed: ${e}`, sc_warn_cli: (n) => `${n} selected PC(s) cannot run scripts yet (client older than 1.30 or not reinstalled) — jobs will stay "waiting"`, sc_wait_h: "Commands are pushed to each PC instantly · offline PCs show “waiting” and run once they come back (within 24 h)", sc_hist_h2: "Status refreshes every 5 s", sc_custom_edit: "Edit the package name before running", pu_title: "Pending Windows updates", pu_none: "Up to date ✓", pu_n: (n) => `${n} pending`, pu_install: "Install all updates", pu_more: (n) => `and ${n} more`, pu_job: "Install Windows updates (all)", w_pupd: (n) => `${n} updates pending`, is_pupd: "Windows updates pending", ovc_pupd: "Updates pending", w_remote: "Remote", rp_nonote: "Remote session (no work log yet)",
    rp_auto: "Detected", rp_add: (a) => `Installed: ${a}`, rp_rem: (a) => `Removed: ${a}`, rp_hw: (w, a, b) => `${w} changed ${a} → ${b}`, rp_hw_ask: "No repair logged for this —",
    rp_none: "No repair history for this device yet", rp_none_h: "Use “Log a repair” for on-site work, or write a work log while remoting — it all shows here", rp_c_type: "Type",
    tab_dev: "Devices", dv_find: "Find a device", dv_find_ph: "Name, model, SN, IP or MAC", dv_csv: "Export device register (CSV)", dv_find_h: "Searches peripherals on every PC · click a row to open that PC",
    dv_find_empty: "No PC has sent device data yet (needs installer 1.4.2+)", dv_find_n: (n) => `${n} devices in total — type to search`, dv_find_no: "No matching device",
    dv_h_dev: "Device", dv_h_type: "Type", dv_h_pc: "PC", dv_h_site: "Site", dv_h_st: "Status", dv_h_detail: "Details", dv_h_id: "IP / SN / ID",
    dv_ready: "devices ready", dv_checked: "Last checked", dv_t_pr: "Printers ready", dv_t_mon: "Monitors", dv_t_bat: "Battery health",
    dv_c_printers: "Printers", dv_c_nets: "Network adapters", dv_c_drives: "Mapped drives", dv_c_battery: "Battery", dv_c_monitors: "Monitors", dv_c_audio: "Audio & Bluetooth", dv_c_usb: "USB devices", dv_c_lan: "Devices on the LAN",
    dv_lan_h: "Hosts this PC has talked to on its subnet", dv_drv_h: "For the signed-in user", dv_nbad: (n) => `${n} need attention`, dv_more: (n) => `+ ${n} more · show all`,
    dv_none: "No device data for this PC yet", dv_none_h: "Install the setup on this PC and data will arrive every 30 minutes", dv_none_old: "This PC runs an older installer — use “Reinstall / update” to send device data",
    dv_foot: "Items needing attention are listed first · status as reported by the PC's Windows at the last check (every 30 min and when the customer asks for help)",
    dv_default: "Default", dv_inuse: "In use", dv_soft: "Software", dv_virtual: "Virtual printer", dv_prlan: "Network · IP port", dv_usb_c: "USB", dv_prshare: "Shared from another PC", dv_port: "Port",
    dv_jobs: (n) => `${n} jobs queued`, dv_nojobs: "No jobs queued", dv_disabled: "Disabled", dv_wifioff: "Not connected", dv_unplug: "Cable unplugged", dv_weak: "Weak signal", dv_weak_h: "Below 50%", dv_conn: "Connected", dv_sig: "Signal", dv_link: "Link",
    dv_reach: "Reachable", dv_noreach: "Unreachable", dv_noreach_h: "Target host not responding", dv_battery: "Battery", bt_good: "Good", bt_wear: "Wearing", bt_replace: "Replace", bt_health: "Health (vs new)", bt_cap: "Capacity now / new", bt_cycles: "Cycles",
    dv_monitor: "Monitor", dv_mon_off: "Inactive", dv_internal: "Built-in", dv_inch: (n) => `${n}"`, dv_year: (y) => `Made ${y}`, dv_drvbad: "Driver problem", dv_notconn: "Not connected", dv_paired: "Paired",
    dv_working: "Working", dv_removed: "Unplugged", dv_lastseen: (d) => `Last seen ${d}`, dv_resp: "Responding", dv_stale: "Not seen recently", dv_gw: "Gateway",
    dv_err_1: (c) => `Device Manager code ${c} — misconfigured`, dv_err_10: (c) => `Device Manager code ${c} — cannot start`, dv_err_22: (c) => `Device Manager code ${c} — disabled`, dv_err_28: (c) => `Device Manager code ${c} — no driver`, dv_err_31: (c) => `Device Manager code ${c} — driver failed to load`, dv_err_43: (c) => `Device Manager code ${c} — device reported a problem`, dv_err_x: (c) => `Device Manager code ${c}`,
    pr_ready: "Ready", pr_PowerSave: "Ready (power save)", pr_Offline: "Offline", pr_Error: "Error", pr_PaperJam: "Paper jam", pr_PaperOut: "Out of paper", pr_NoToner: "Out of toner/ink", pr_DoorOpen: "Door open", pr_NotAvailable: "Not available", pr_OutOfMemory: "Out of memory", pr_UserIntervention: "Needs attention", pr_PaperProblem: "Paper problem", pr_ServerUnknown: "Sharing PC not responding", pr_Paused: "Paused", pr_TonerLow: "Toner/ink low", pr_OutputBinFull: "Output tray full", pr_ManualFeed: "Waiting for manual feed",
    cls_Mouse: "Mouse", cls_Keyboard: "Keyboard", cls_HIDClass: "HID device", cls_DiskDrive: "Flash drive / disk", cls_WPD: "Portable device", cls_Image: "Scanner / camera", cls_Camera: "Camera", cls_SmartCardReader: "Card reader", cls_Printer: "Printer", cls_MEDIA: "Audio device", cls_Net: "Network adapter", cls_Bluetooth: "Bluetooth", cls_Biometric: "Fingerprint reader", cls_Ports: "Serial port",
    dl_add_printer: (a) => `New printer: ${a}`, dl_rem_printer: (a) => `Printer removed: ${a}`, dl_add_monitor: (a) => `Monitor added: ${a}`, dl_rem_monitor: (a) => `Monitor removed: ${a}`, dl_chg_monitor: (a, b) => `Monitor changed: ${a} → ${b}`, dl_bat: (a, b) => `Battery health dropped ${a}% → ${b}%`, dl_t_dev: "Device", dl_t_bat: "Battery",
    tk_devs: "Devices at time of request",
    ai_title: "AI ticket analysis", ai_help: "When a ticket arrives, AI summarises likely causes + fix steps · read-only, never runs anything on customer PCs", ai_model: "Model", ai_m_sonnet: "Claude Sonnet — best value (recommended)", ai_m_opus: "Claude Opus — most thorough, pricier", ai_m_haiku: "Claude Haiku — fastest, cheapest",
    ai_auto: "Analyse every ticket customers send (tickets you create: click to analyse)", ai_shot: "Send the customer's screenshot to AI too (more accurate, image goes to Anthropic)", ai_use: (n, k) => `This month: ${n} calls · about ${k}k tokens (see actual cost at console.anthropic.com)`,
    ai_privacy: "Sent for analysis: customer text, collected diagnostics, devices, repair history and similar closed tickets — never passwords or keys · the key stays on this PC", ai_getkey: "Get an API key", ai_test: "Test key", ai_test_ok: (m) => `Works · ${m}`, ai_saved: "AI settings saved",
    ai_card: "AI analysis", ai_setup_h: "Not enabled", ai_setup: "Set up AI", ai_busy: "Analysing… (about 5–20 s)", ai_none: "Not analysed yet", ai_run: "Analyse with AI", ai_rerun: "Re-analyse", ai_secs: (n) => `${n}s`,
    ai_causes: "Likely causes", ai_steps: "Suggested steps", ai_caution: "Caution:", ai_c_hi: "Likely", ai_c_md: "Possible", ai_c_lo: "Unlikely", ai_disc: "AI only reads data and never runs anything on customer PCs · it can be wrong, check before acting",
    ai_selffix: (b) => `Ask the customer to press “${b}” in the “Report a PC problem” window first — may fix it without remoting`, fx_printer: "Printer stuck", fx_network: "No internet", fx_cleanup: "Slow / disk full", fx_audio: "No sound",
    cc_btn: "Let Claude fix", cc_title: (id) => `Let Claude fix ${id}`, cc_fix: "Fix it, then close the ticket", cc_report: "Diagnose and report first", cc_ai: "Include AI analysis", cc_copy: "Copy again", cc_copied: "Copied ✓ — paste it in your Claude chat", cc_copyfail: "Couldn't copy automatically — select the text above and press Ctrl+C",
    cc_h1: "Open the Claude chat linked to this PC (Remote Desktop project) and paste", cc_h2: "Claude remotes in via RustDesk and asks before anything irreversible", cc_h3: "If RustDesk asks for a password, a person must type it — tick Remember password once",
    cc_l_job: (id, t) => `Task: fix ticket ${id} “${t}”`, cc_l_pc: (n, ip, g, u, s) => `PC: ${n} (VPN ${ip}) · ${g} · user ${u} · now ${s}`, cc_l_contact: (c) => `On-site contact: ${c}`, cc_l_text: (x) => `Customer wrote: ${x}`, cc_l_diag: (h) => `Collected at request (${h})`, cc_l_inv: (x) => `PC: ${x}`,
    cc_l_ai: "AI analysis:", cc_l_self: (b) => `AI suggests customer self-fix: ${b}`, cc_l_sim: (id, t, x) => `Similar before: ${id} “${t}” — fixed by: ${x}`, cc_l_log: "Already done:",
    cc_l_how: "How to work", cc_l_h1: (n) => `1. Open RemoteDesk, click “Remote” on ${n} and work in RustDesk`, cc_l_h2f: "2. Fix until it works; ask before anything irreversible (deleting, uninstalling, restarting)", cc_l_h2r: "2. Find the cause and report first, don't fix yet", cc_l_h3: "3. The customer sees the screen; don't open personal files beyond what's needed", cc_l_h4: (id) => `4. When done, log the work on ${id} (by: claude), add a repair entry, and set the status`,
    by_claude: "Claude fixed",
    nav_overview: "Overview", ov_search: "Search PCs by name / IP / user / SN", ov_all: "All PCs", ov_all_h: "By site · needing attention first", ov_user: "User / model", ov_seen: "Last seen", h_status: "Status",
    ov_sub: (d, tm) => `${d} · updated ${tm}`, ds_status: "PC status", ds_usable: "usable now", ds_ok: "Online, healthy", ds_warn: "Online, needs attention", ds_off: "Offline", ds_ok_s: "OK", ds_nopc: "No PCs yet",
    ds_issues: "Issues found", ds_all_pc: "All PCs", is_eos: "Windows out of / near end of support", is_crack: "Crack found", is_patch: "No Windows update 45+ days", is_av: "Antivirus off", is_disk: "Disk low / unhealthy", is_off: "Offline 7+ days", is_pr: "Printer not ready", is_rtool: "New remote tool",
    ds_remote: "Remote sessions, last 14 days", ds_rm_h: "Hover a bar for details", ds_rm_sum: (m, n) => `sessions · ${m} min · ${n} today`, ds_rm_tip: (d, n, m) => `Day ${d} · ${n} sessions · ${m} min`,
    ds_nodata: "No data yet", ds_pr: "Printers", ds_pr_ok: "ready", ds_pr_bad: (n) => `${n} not ready — see that PC's Devices tab`, ds_dev_wait: "No PC has sent device data yet", ds_bat: "Laptop batteries", ds_bat_avg: (n) => `average battery health · ${n} PCs`, ds_bat_weak: (n) => `${n} battery(ies) below 60% — replace`,
    req_t: "Customer requests", req_h: "From the “Report a PC problem” button", req_none: "Nothing pending", req_none_h: "Requests from customers' PCs show here with AI analysis", req_done: "Resolved", req_closed: "Resolved", req_fix: "Self-fix didn't work", req_self: (b) => `ask customer to press “${b}”`, req_detail: "Request details",
    rc_sub: (n, m) => `Today ${n} · ${m} min`, rc_min: (m) => `${m} min total`, rc_add: "+ Log", hist_all: "View full history",
    f_group: "Group", f_setup: "Old installer", bulk_n: (n) => `${n} selected`, bulk_to: "Move to group…", bulk_move: "Move", g_moved: (n, g) => `Moved ${n} PC(s) to “${g}”`,
    ds_disk: "Low disk space", ds_disk_h: "Least free on C:", ds_free: (g, p) => `${g} GB free (${p}%)`, ds_up: "Restarts / Windows updates", ds_up_h: "Longest first", ds_boot: (n) => `up ${n} days`, ds_patch: (n) => `updated ${n} days ago`, ds_patch_na: "update date unknown",
    w_actwin: "Windows not activated", w_actoff: "Office not activated", is_actwin: "Windows not activated", is_actoff: "Office not activated",
    s_actwin: "Windows activation", s_actoff: "Office activation", act_ok: "Activated ✓", act_no: "Not activated", act_unk: "Unknown",
    acto_ok: "Activated ✓", acto_hook: "Activated (as shown in Office · not activated in Windows licensing)", acto_no: "Not activated", acto_m365: "Microsoft 365 (subscription)", acto_unk: "Unknown", acto_none: "No Office",
    ds_act: "Activation", ds_act_h: "Red = not activated", ds_act_win: (a, n) => `Windows ${a}/${n} PCs`, ds_act_off: (a, n) => `Office ${a}/${n} PCs`, ds_act_bad: (w, o) => `Not activated: Windows ${w} · Office ${o}`, ds_act_ok: "All PCs activated",
    g_addpc: "Add PCs", g_addpc_t: (g) => `Add PCs to “${g}”`, g_addpc_none: "Every PC is already in this group", g_addpc_go: (n) => `Add ${n} PC(s)`, g_addpc_pick: "Pick PCs to add", g_addpc_q: "Search PCs",
    w_actexp: (a, n) => n > 0 ? `${a} activation expires in ${n} days` : `${a} activation expired`, is_actexp: "Activation expiring (≤30 days)", act_left: (n) => `${n} days left`, act_perm: "permanent", act_grace: (n) => `grace period ${n} days left`, ds_act_exp: (n) => `${n} PC(s) expiring within 30 days`,
    n_pc: (n) => `${n} PC(s)`, ds_pr_bad2: (n) => `${n} not ready — see which PC`, ds_pr_all: "See printers on every PC",
    apps_n: (n) => `${n} programs`, apps_t: (n) => `Installed programs · ${n}`, apps_q: "Search program / publisher", apps_h_name: "Program", apps_h_ver: "Version", apps_h_pub: "Publisher", apps_h_date: "Installed", apps_h_size: "Size", apps_new: "New", apps_rt: "Remote tool",
    apps_s_name: "Name", apps_s_new: "Newest", apps_s_size: "Size", apps_csv: "Export CSV", apps_note: "From Windows (programs installed for all users) · version/publisher/date arrive once the PC runs the new installer",
    nav_today: "Today", nav_tickets: "Tickets", nav_fleet: "All devices", hi_m: "Good morning", hi_a: "Good afternoon", hi_e: "Good evening",
    today_sub: (d, n) => n ? `${d} · ${n} things to look at before customers call` : `${d} · nothing pending`, k_tk: "Open tickets", k_tk_s: (n) => `${n} new, not picked up`, k_dev_s: "Devices with warnings", k_work: "Today's work", k_work_s: (m) => `${m} min total`,
    q_title: "Needs attention", q_sort: "Tickets first, then by urgency", q_empty: "Nothing pending — nice!", sites_t: "Customers / sites", sites_h: "Device health", recent_t: "Recent remotes", ov_todo: "Needs attention", ov_todo_h: "Worst first · click a row to open the PC", ov_all_c: "All", ov_none: "Nothing needs action", ov_online: "online", set_tabs: { inst_title: "Installer", om_title: "Omada", rj_title: "Ruijie", ai_title: "AI", mob_title: "Mobile", bk_title: "Backup", line_title: "LINE" }, w_more: (n) => `+${n} show all`, w_less: "Less", ov_todo_sub: (on, off) => `${on} online · ${off} offline · worst first · click to open`, ov_none_f: "No PC has this issue", ov_open: "Open PC details", ov_more: (n) => `+${n}`, ovc: { eos: "Windows EOL", actwin: "Windows not activated", actoff: "Office not activated", actexp: "Activation expiring", crack: "Crack", patch: "No updates 45+ d", pupd: "Updates pending", av: "AV off", disk: "Disk", off: "Offline 7+ d", printer: "Printer", rtool: "New remote tool" }, st_usable: "Usable now", st_of: (n) => `/${n} PCs`, st_warn: "Online, needs care", st_off: "Offline", st_off30: (n) => n ? `${n} gone over 30 days` : "None gone over 30 days", st_net: "Network devices down", st_net_ok: "Network OK", st_net_none: "Omada not set up", st_rm: "Remotes today", st_rm_d: (m, n) => `${m} min total` + (n ? ` · ${n} not logged` : ""), st_none: "None", ov_site: "Site", ov_probs: "All issues", ov_n_probs: (n) => `${n} issues`, today_s: "Today",
    no_contact: "No contact yet", no_sites: "No groups/sites yet", no_note: "No work log yet", no_work: "No remote sessions today", open: "Open", view: "View", to_tk: "Create ticket from this warning",
    st_new: "New", st_doing: "In progress", st_wait: "Waiting on customer", st_done: "Done", tf_open: "Open", tf_new: "New", tf_doing: "In progress", tf_wait: "Waiting", tf_done: "Done", min: "min",
    tk_new: "New ticket", tk_sub: "Phone · customer help button · self-fix · warnings, in one place", tk_none: "No tickets here", tk_pick: "Pick a ticket on the left",
    src_help: "Sent from customer PC", src_fix: "Customer self-fix", src_phone: "Phone call", src_alert: "From a warning", src_line: "From LINE",
    tk_remote: "Remote into this PC", tk_dev: "Device info", tk_time: (m) => `${m} min spent`, tk_cust: "Customer wrote", tk_detail: "Details", tk_diag: "Diagnostics captured when the customer sent it",
    free_pct: (n) => `${n}% free`, ram_used: "RAM in use", net_t: "Internet / DNS", net_ok: "OK", net_down: "No internet", dns_down: "DNS failing", n_times: (n) => `${n}×`, crash_1h: "App crashes (1 h)",
    pq_stuck: (s) => `Stuck print jobs: ${s}`, tk_sim: (d, n) => `Seen before: ${d} ${n} —`, tk_shot: "Screenshot attached by customer", tk_log: "Work log", tk_note_ph: "Add a note, e.g. called the customer",
    tk_f_dev: "Device", tk_nodev: "— no device yet —", tk_f_title: "Subject", tk_f_title_ph: "e.g. front-desk printer not printing", tk_f_contact: "Reported by / phone", tk_f_contact_ph: "e.g. Ms. A 08x-xxx-xxxx", tk_f_text: "Details", tk_create: "Create ticket", tk_made: (id) => `Ticket ${id} created`,
    w_crack: (c) => `Crack found: ${c}`, w_av: "Antivirus is off", w_smart: (h) => `Disk health: ${h}`, w_patch: (n) => `No Windows update for ${n} days`, w_rtool: (a) => `New remote tool installed: ${a}`,
    s_sec: "Security", s_av: "Antivirus", s_patch: "Last update", s_disk_h: "Disk health", s_apps: "Installed programs", s_chg: "Recent changes", s_err: "Errors (24 h)",
    upd_btn: (v) => `New version v${v} — update`, upd_confirm: (v) => `Click again to update to v${v}`, upd_doing: "Downloading and verifying…",
    upd_done: "Updated — the new version opens in a few seconds; you can close this window",
    tools: "Tools", tools_lead: "Everything laid out — no menu to open", set_lead: "Grouped on the left, full width on the right", lang: "Language", quit: "Quit RemoteDesk", quit2: "Click again to quit", bye: "RemoteDesk has quit — you can close this window",
    exp_assets: "Export device list (Excel)", exp_done: (n) => `Exported ${n} devices (Downloads)`, e_upd: "System info as of",
    inbox_help: "Files sent to this computer over the VPN wait here; Receive saves them to Downloads\\RemoteDesk",
    wl_title: (n) => `Work log · ${n}`, wl_ph: "What did you fix? e.g. removed ohook crack, updated printer driver", wl_help: "Saved in this device's session history · Ctrl+Enter to save", wl_saved: "Work log saved", wl_col: "Work log",
    v_cards: "Cards", v_table: "Table", s_all: "All", online_t: "Online", offline_t: "Offline", need_t: "Needs attention", w_setup_s: "Not on new version",
    tab_ov: "Overview", tab_sys: "System", tab_hist: "Repair history", i_conn: "Connection", note_t: "Notes", note_none: "No notes yet — use Edit name/group to add",
    s_hw: "Hardware", s_net: "User & network", s_edition: "Edition", s_ver: "Version", s_arch: "Architecture", i_sys_none_t: "No system info yet", i_sys_na: "System info is available for Windows devices only",
    w_setup: "Not on the new version — click to install", push_new: "Install on this device", push_upd: "Reinstall / update", push_again: "Send again", push_sending: "Sending…",
    push_help: "Sends the setup file to this device and opens a remote session", push_off: "The device must be online",
    push_done: "Link ready (copied) and the remote session is opening<br><b>In the remote screen:</b> open a browser → paste the link (Ctrl+V) → Enter → open <b>RemoteDesk-Setup.exe</b> → <b>Yes</b><br>One-time link, expires in 15 minutes",
    push_done_norc: "Link ready (copied) but RustDesk couldn't open — press Remote yourself, then in the remote screen open a browser → paste the link → open <b>RemoteDesk-Setup.exe</b> → <b>Yes</b>",
    push_copy: "Copy link",
    i_warn: "Needs attention", w_off: (n) => `Offline for ${n} days`, w_disk: (p, f) => `Drive C: ${p}% free (${f} GB)`, w_boot: (n) => `No restart for ${n} days`,
    w_w10: "Windows 10 out of updates (OK only with ESU)", w_eos: (v) => `Windows ${v} out of updates`, w_eos_soon: (v, n) => `Windows ${v} updates end in ${n} days`,
    i_device: "Device", i_status: "Status", i_os: "System", i_link: "Connection", i_site: "Site", i_hist: "Recent sessions",
    i_hist_n: (n) => `${n} sessions to this device`, i_hist_none: "No sessions to this device yet", i_sys: "System info",
    i_sys_none: "No data from this device yet — run the new setup file on it; data then arrives and refreshes every 30 min",
    s_model: "Make / model", s_user: "Signed-in user", s_nouser: "Nobody signed in", s_disk: "Drive C:", s_disk_v: (f, a) => `${f} / ${a} GB free`, s_boot: "Last boot", s_host: "Computer name",
    s_upd: (d) => `As of ${d} · refreshes every 30 min and at sign-in`, recv_auto: (n, d) => `Received ${n} file(s) → ${d}`,
    copied: "Copied", pw_ask: "New password (at least 8 characters):", pw_set: "Password set",
  },
};
let lang = "th";
const t = (k, ...a) => { const v = (T[lang] && T[lang][k]) ?? T.th[k] ?? k; return typeof v === "function" ? v(...a) : v; };
const ICONS = {
  term: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="m7 9 3 3-3 3M13 15h4"/>',
  copy: '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  edit: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m17 8-5-5-5 5M12 3v12"/>',
  chev: '<path d="m6 9 6 6 6-6"/>',
  chevr: '<path d="m9 6 6 6-6 6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  grip: '<circle cx="9" cy="5" r="1.1"/><circle cx="15" cy="5" r="1.1"/><circle cx="9" cy="12" r="1.1"/><circle cx="15" cy="12" r="1.1"/><circle cx="9" cy="19" r="1.1"/><circle cx="15" cy="19" r="1.1"/>',
  dots: '<circle cx="5" cy="12" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/>',
  pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
  user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.5 5h13L22 12v6a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2v-6z"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>',
  printer: '<path d="M6 9V3h12v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
  usb: '<path d="M12 2v14M8 6l4-4 4 4M7 12v3a5 5 0 0 0 10 0v-3"/>',
  wifi: '<path d="M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M2 9a15 15 0 0 1 20 0M12 20h.01"/>',
  lan: '<rect x="3" y="4" width="18" height="6" rx="1"/><rect x="3" y="14" width="18" height="6" rx="1"/><path d="M7 7h.01M7 17h.01"/>',
  drive: '<rect x="2" y="13" width="20" height="8" rx="2"/><path d="M6 17h.01M10 17h.01M12 3v7M8 7l4 4 4-4"/>',
  battery: '<rect x="2" y="7" width="17" height="10" rx="2"/><path d="M22 11v2M6 11v2"/>',
  audio: '<path d="M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  bt: '<path d="m7 7 10 10-5 5V2l5 5L7 17"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pulse: '<path d="M3 12h4l3 8 4-16 3 8h4"/>',
  ticket: '<path d="M4 5h16v4a3 3 0 0 0 0 6v4H4v-4a3 3 0 0 0 0-6z"/>',
  monitor: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
  phone: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  wrench: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.6 2.6-2.4-.6-.6-2.4z"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17h.01"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7"/>',
  table: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 10h18M3 15h18M9 4v16"/>',
  shield: '<path d="M12 3 4 6v6c0 5 3.4 8.4 8 9 4.6-.6 8-4 8-9V6z"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.6 3.8 5.6 3.8 9s-1.3 6.4-3.8 9c-2.5-2.6-3.8-5.6-3.8-9s1.3-6.4 3.8-9z"/>',
  power: '<path d="M12 3v9"/><path d="M6.4 6.4a8 8 0 1 0 11.2 0"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><path d="m7 10 5 5 5-5M12 15V3"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  flame: '<path d="M12 22c4 0 7-3 7-7 0-4-3-6-4-10-2 2-3 4-3 6-1-1-2-2-2-4-2 2-5 5-5 8 0 4 3 7 7 7z"/>',
  bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.9 1.9 0 0 0 3.4 0"/>',
  ext: '<path d="M14 4h6v6"/><path d="M20 4 10 14"/><path d="M19 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1h5"/>',
  file: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
};
const ic = (n) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ""}</svg>`;
document.querySelectorAll("[data-i]").forEach((e) => (e.outerHTML = ic(e.dataset.i)));
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

let SESS = (() => { try { return localStorage.getItem("rd.sess") || sessionStorage.getItem("rd.sess") || ""; } catch { return ""; } })();
function setSess(s, remember) {
  SESS = s || "";
  try { localStorage.removeItem("rd.sess"); sessionStorage.removeItem("rd.sess"); if (SESS) (remember ? localStorage : sessionStorage).setItem("rd.sess", SESS); } catch {}
}
async function api(path, body) {
  const opt = { headers: { "X-Token": TOKEN, "X-Session": SESS } };
  if (body instanceof FormData) { opt.method = "POST"; opt.body = body; }
  else if (body !== undefined) { opt.method = "POST"; opt.headers["Content-Type"] = "application/json"; opt.body = JSON.stringify(body); }
  const r = await fetch(path, opt);
  const j = await r.json().catch(() => ({}));
  if (r.status === 401 && path !== "/api/auth") { authGate().then(() => location.reload()); return new Promise(() => {}); }
  if (!r.ok) throw new Error(j.error || r.statusText);
  return j;
}
function toast(msg, err) {
  const el = $("#toast"); el.textContent = msg; el.className = "show" + (err ? " err" : "");
  clearTimeout(toast.h); toast.h = setTimeout(() => (el.className = ""), 3500);
}

function applyLang() {
  document.documentElement.lang = lang;
  $$("[data-t]").forEach((e) => (e.textContent = t(e.dataset.t)));
  $$("[data-tp]").forEach((e) => (e.placeholder = t(e.dataset.tp)));
  $$("[data-lang]").forEach((b) => b.classList.toggle("on", b.dataset.lang === lang));
  render(); renderPeers();
}

// ---------- state ----------
let S = null, peers = [], qrMode = "vpn", showPw = false, sendPeer = null;
let labels = {}, editIp = null, settings = { watch: {} }, lat = {}, groups = [];
const ls = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch { return d; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
let sel = ls("rd.sel", "");
const tclosed = new Set(ls("rd.tclosed", []));
const closed = new Set((() => { try { return JSON.parse(localStorage.getItem("rd.closed") || "[]"); } catch { return []; } })());
const disp = (p) => (labels[p.ip] && labels[p.ip].name) || p.name;
const grpOf = (p) => (labels[p.ip] && labels[p.ip].groupId) || "";
const gById = (id) => groups.find((g) => g.id === id);
const kids = (id) => groups.filter((g) => (g.parent || "") === id).sort((a, b) => (a.order - b.order) || a.name.localeCompare(b.name));
function subtree(id) { const out = new Set([id]); const walk = (i) => kids(i).forEach((k) => { if (!out.has(k.id)) { out.add(k.id); walk(k.id); } }); walk(id); return out; }
function pathOf(id) { const p = []; let g = gById(id), n = 0; while (g && n++ < 50) { p.unshift(g); g = gById(g.parent || ""); } return p; }
function gColor(id) { const p = pathOf(id); for (let i = p.length - 1; i >= 0; i--) if (p[i].color) return p[i].color; return ""; }
function inSel(p) { if (!sel) return true; if (sel === "__none__") return !grpOf(p); return subtree(sel).has(grpOf(p)); }
function countIn(pred) { const l = peers.filter(pred); return [l.filter((p) => p.online).length, l.length]; }

async function refresh() {
  try { S = await api("/api/status"); } catch (e) { toast(e.message, true); return; }
  if (!refresh.done) { refresh.done = true; if (S.lang && S.lang !== lang) { lang = S.lang; applyLang(); return; } }
  render();
}

function vpnState() {
  const ts = (S && S.tailscale) || {};
  if (!ts.installed) return "none";
  if (ts.state === "Running") return "on";
  if (ts.state === "NeedsLogin") return "login";
  return "off";
}

function render() {
  if (!S) return;
  const ts = S.tailscale || {}, rd = S.rustdesk || {}, vs = vpnState();
  const lan = (S.lan || [])[0] || "";

  // top bar
  $("#vpnDot").className = "vdot " + (vs === "on" ? "ok" : vs === "off" ? "warn" : "bad");
  $("#vpnLbl").title = t("link_" + vs) + (vs === "on" && ts.ip ? " · " + ts.ip : "");
  $("#appVer").textContent = S.version ? "v" + S.version : "";
  $("#vpnSw").checked = vs === "on";
  $("#vpnSw").disabled = vs === "none";
  const secOk = vs === "on" && rd.installed && !!S.password && !ts.shieldsUp;
  $("#secDot").className = "dotw " + (secOk ? "ok" : "bad");
  $("#secDot2").className = "dotw " + (secOk ? "ok" : "bad");

  // this node
  $("#vName").textContent = S.hostname || "—";
  const ready = vs === "on" && rd.installed;
  $("#selfRing").className = "ring " + (ready ? "ok" : "warn");
  const stKey = !ts.installed ? "st_nots" : !rd.installed ? "st_nord" : vs === "login" ? "st_login" : vs === "on" ? "st_ready" : "st_lan";
  $("#selfState").textContent = t(stKey);
  $("#selfState").className = "node-state" + (ready ? " ok" : "");
  const hint = $("#selfHint");
  const hk = !ts.installed ? ["hint_nots", "do_install", "ts-download"] : !rd.installed ? ["hint_nord", "do_install", "rd-download"]
    : vs === "login" ? ["hint_login", "do_login", "vpn"] : vs === "off" ? ["hint_off", "do_on", "vpn"] : null;
  hint.hidden = !hk;
  if (hk) hint.innerHTML = `${esc(t(hk[0]))}<button type="button" data-fix="${hk[2]}">${esc(t(hk[1]))} →</button>`;

  $("#vVpn").textContent = (vs === "on" && ts.ip) || "—";
  $("#vLan").textContent = (S.lan || []).join(", ") || "—";
  $("#vId").textContent = rd.id || "—";
  $("#vPw").textContent = S.password ? (showPw ? S.password : "••••••••") : "—";

  const qv = qrMode === "lan" ? lan : (vs === "on" ? ts.ip : "");
  $("#qrText").textContent = qv || "—";
  const box = $("#qr");
  if (qv && box.dataset.v !== qv) { const q = qrcode(0, "M"); q.addData(qv); q.make(); box.innerHTML = q.createImgTag(5, 4); box.dataset.v = qv; }
  else if (!qv) { box.innerHTML = ""; box.dataset.v = ""; }

  // security dialog
  const mark = (id, ok) => { const e = $(id); e.textContent = ok ? "✓" : "!"; e.className = ok ? "ok" : "bad"; };
  mark("#sTs", vs === "on"); mark("#sRd", !!rd.installed); mark("#sPw", !!S.password); mark("#sShield", !ts.shieldsUp);
  $("#shieldSw").checked = !!ts.shieldsUp;
  drawTopo();
}

// ---------- devices ----------
const osLabel = (o) => ({ windows: "WIN", macOS: "MAC", linux: "LNX", iOS: "iOS", android: "AND" }[o] || (o || "?").slice(0, 3).toUpperCase());

const ipsOf = (ip) => { const p = peerBy(ip); return [ip, ...((p && p.old) || []).map((o) => o.ip)]; };
// ถ้าเครื่องที่ลงใหม่ยังไม่ส่งข้อมูลมา ใช้ข้อมูลล่าสุดของ IP เก่าไปก่อน
function fillMergedInv() {
  for (const p of peers) {
    if (!p.old || inv[p.ip]) continue;
    const c = p.old.map((o) => inv[o.ip]).filter(Boolean).sort((a, b) => new Date(b.received || 0) - new Date(a.received || 0))[0];
    if (c) inv[p.ip] = c;
  }
}
async function loadPeers() {
  try { peers = await api("/api/peers"); } catch { peers = []; }
  setTimeout(notifyNew, 300);
  try { labels = await api("/api/labels"); } catch { labels = {}; }
  try { groups = (await api("/api/groups")).groups || []; } catch { groups = []; }
  try { settings = await api("/api/settings"); } catch {}
  pingAll();
  peers.sort((a, b) => (b.online - a.online) || disp(a).localeCompare(disp(b)) || ipCmp(a, b));
  renderPeers(); drawTopo();
}

// มุมมองตาราง: เรียงตามคอลัมน์ได้
let tSort = ls("rd.tsort", { k: "name", d: 1 });
const picked = new Set();
function peerTable(list) {
  const gp = (p) => pathOf(grpOf(p)).map((g) => g.name).join(" / ");
  const val = { name: (p) => (p.online ? "0" : "1") + disp(p).toLowerCase(), group: gp, status: (p) => (p.online ? 0 : 1), user: (p) => ((inv[p.ip] || {}).user || "").toLowerCase(), model: (p) => (inv[p.ip] ? modelOf(inv[p.ip]) : ""), win: (p) => winShort(inv[p.ip]), ip: (p) => p.ip.split(".").map((x) => x.padStart(3, "0")).join("."), warn: (p) => -warnsOf(p).length };
  const rows = [...list].sort((a, b) => (isNew(b) - isNew(a)) || (() => { const x = val[tSort.k](a), y = val[tSort.k](b); return (x < y ? -1 : x > y ? 1 : 0) * tSort.d || disp(a).localeCompare(disp(b)) || ipCmp(a, b); })());
  const th = (k, lab) => `<th><button type="button" data-sort="${k}" class="${tSort.k === k ? "on" : ""}">${lab}${tSort.k === k ? (tSort.d > 0 ? " ↑" : " ↓") : ""}</button></th>`;
  const allOn = rows.length && rows.every((p) => picked.has(p.ip));
  return `<div class="ptable-wrap"><table class="ptable"><thead><tr><th class="ck"><input type="checkbox" data-pickall ${allOn ? "checked" : ""} aria-label="all"></th>${th("name", t("h_device"))}${th("group", t("h_group"))}${th("ip", "IP VPN")}${th("user", t("s_user"))}${th("model", t("s_model"))}${th("win", "Windows")}${th("warn", t("i_warn"))}<th></th></tr></thead><tbody>
    ${rows.map((p) => { const d = inv[p.ip], w = warnsOf(p); return `<tr class="${p.online ? "" : "off"} ${picked.has(p.ip) ? "picked" : ""} ${isNew(p) ? "isnew" : ""}" data-row="${esc(p.ip)}">
      <td class="ck"><input type="checkbox" data-pick="${esc(p.ip)}" ${picked.has(p.ip) ? "checked" : ""} aria-label="${esc(disp(p))}"></td><td><div class="tname"><span class="sdot ${p.online ? "on" : ""}" title="${t(p.online ? "online" : "offline")}"></span><div>${isNew(p) ? `<span class="tn1"><b>${esc(disp(p))}</b>${newTag(p)}</span>` : `<b>${esc(disp(p))}</b>`}${mgTag(p)}${disp(p) !== p.name ? `<small>${esc(p.name)}</small>` : ""}${newAgo(p)}</div></div></td>
      <td class="cut" title="${esc(gp(p))}">${gp(p) ? `<span class="gdot" style="display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:6px;background:${esc(gColor(grpOf(p)) || "var(--t4)")}"></span>${esc(gp(p))}` : `<span class="fine">${esc(t("ungrouped"))}</span>`}</td><td class="mono">${esc(p.ip)}</td>
      <td>${esc(d && d.user ? String(d.user).split("\\").pop() : "—")}</td><td class="cut" title="${esc(d ? modelOf(d) : "")}">${esc(d ? modelOf(d) : "—")}</td><td>${esc(winShort(d) || "—")}</td>
      <td class="twarn">${w.length ? `<span class="wchip ${w[0].lv}" title="${esc(w.map((x) => x.k).join("\n"))}">${esc(w[0].k)}</span>${w.length > 1 ? `<span class="wchip more" title="${esc(w.slice(1).map((x) => x.k).join("\n"))}">+${w.length - 1}</span>` : ""}` : needsSetup(p) ? `<span class="wchip act">${t("w_setup_s")}</span>` : ""}</td>
      <td class="tact">${goSplit(p, "primary")}</td></tr>`; }).join("")}
  </tbody></table></div>`;
}

// ---------- เตือนเครื่องที่ต้องดูแล ----------
// วันหมดอัปเดตจาก Microsoft Lifecycle (Windows 11 Home/Pro และ Enterprise/Education)
const EOS_HOME = { "21H2": "2023-10-10", "22H2": "2024-10-08", "23H2": "2025-11-11", "24H2": "2026-10-13", "25H2": "2027-10-12", "26H1": "2028-03-14" };
const EOS_ENT = { "21H2": "2024-10-08", "22H2": "2025-10-14", "23H2": "2026-11-10", "24H2": "2027-10-12", "25H2": "2028-10-10" };
const DAY = 86400000;
function eosOf(d) {
  const os = String(d.os || "");
  if (!os || /LTSC|LTSB|Server/i.test(os)) return null;
  if (/Windows 10/i.test(os)) return { date: "2025-10-14", w10: true };
  if (!/Windows 11/i.test(os)) return null;
  const tbl = /Enterprise|Education/i.test(os) ? EOS_ENT : EOS_HOME;
  return tbl[d.displayVersion] ? { date: tbl[d.displayVersion] } : null;
}
// สถานะ Activate จาก SoftwareLicensingProduct (LicenseStatus 1 = Licensed)
function actOf(d) {
  if (!d || !("lic" in d)) return null;
  const L = arr(d.lic), ids = String(d.officeIds || "");
  // วันที่เหลือก่อนต้อง Activate ใหม่ (KMS/Volume) หรือก่อนหมดช่วงทดลอง · 0 = ไม่มีวันหมด (เช่น Retail/OEM/ดิจิทัล)
  const pick = (l) => { const ok = l.filter((x) => x.st === 1); const best = ok.sort((a, b) => (a.grace || 1e12) - (b.grace || 1e12)).pop() || l[0]; return best; };
  const days = (x) => (x && x.grace > 0 ? Math.floor(x.grace / 1440) : 0);
  const w = L.filter((x) => x.app === "win"), o = L.filter((x) => x.app === "office");
  const wb = pick([...w]), ob = pick([...o]);
  const win = w.some((x) => x.st === 1) ? "ok" : w.length ? "no" : "unk";
  // officeSeen = สถานะที่ตัว Office แสดงจริง (1/0) · ข้อมูลเก่าไม่มีค่านี้ → ดูจาก ohook แทน
  const seen = d.officeSeen === 1 ? 1 : d.officeSeen === 0 ? 0 : (d.ohook === true || arr(d.crack).some((c) => /ohook/i.test(c))) ? 1 : -1;
  const office = o.some((x) => x.st === 1) ? "ok" : seen === 1 && (o.length || ids) ? "hook" : o.length ? "no" : /365|O365/i.test(ids) ? "m365" : ids ? "unk" : "none";
  const oName = ((ob || {}).name || ids.split(",")[0] || "").replace(/^Office\s*\d*,?\s*/i, "").replace(/_.*$/, "");
  return { win, office, oName, kms: /KMS|VOLUME/i.test((wb || {}).desc || ""), okms: /KMS|VOLUME/i.test((ob || {}).desc || ""), wDays: days(wb), oDays: days(ob) };
}
const actLv = (st, n) => (st === "no" ? "bad" : st === "ok" && n > 0 ? (n <= 7 ? "bad" : n <= 30 ? "mid" : "") : "");
const actTxt = (st, n, kms) => st === "ok" ? t("act_ok") + (kms ? " (KMS)" : "") + (n > 0 ? ` · ${t("act_left", n)}` : ` · ${t("act_perm")}`) : st === "no" ? t("act_no") + (n > 0 ? ` · ${t("act_grace", n)}` : "") : t("act_" + st);
function warnsOf(p) {
  const w = [], d = inv[p.ip], now = Date.now();
  if (!p.online && p.lastSeen) { const n = Math.floor((now - new Date(p.lastSeen)) / DAY); if (n >= 30) w.push({ lv: "bad", c: "off", k: t("w_off", n) }); else if (n >= 7) w.push({ lv: "mid", c: "off", k: t("w_off", n) }); }
  if (!d) return w;
  if (d.diskGB > 0 && d.diskFreeGB / d.diskGB < 0.1) w.push({ lv: "bad", c: "disk", k: t("w_disk", Math.round((d.diskFreeGB / d.diskGB) * 100), d.diskFreeGB) });
  if (d.lastBoot) { const n = Math.floor((now - new Date(d.lastBoot)) / DAY); if (n >= 30) w.push({ lv: "mid", c: "boot", k: t("w_boot", n) }); }
  const e = eosOf(d);
  if (e) {
    const left = Math.ceil((new Date(e.date + "T00:00:00") - now) / DAY);
    if (left <= 0) w.push({ lv: "bad", c: "eos", k: e.w10 ? t("w_w10") : t("w_eos", d.displayVersion) });
    else if (left <= 60) w.push({ lv: "mid", c: "eos", k: t("w_eos_soon", d.displayVersion, left) });
  }
  crackOf(d).forEach((c) => w.push({ lv: "bad", c: "crack", k: t("w_crack", c) }));
  const ac = actOf(d);
  if (ac && ac.win === "no") w.push({ lv: "bad", c: "actwin", k: t("w_actwin") });
  else if (ac && actLv(ac.win, ac.wDays)) w.push({ lv: actLv(ac.win, ac.wDays), c: "actexp", k: t("w_actexp", "Windows", ac.wDays) });
  if (ac && ac.office === "no") w.push({ lv: "bad", c: "actoff", k: t("w_actoff") });
  else if (ac && actLv(ac.office, ac.oDays)) w.push({ lv: actLv(ac.office, ac.oDays), c: "actexp", k: t("w_actexp", "Office", ac.oDays) });
  const df = d.defender, others = (d.avs || []).filter((a) => !/defender/i.test(a));
  if (df && !df.rt && !others.length) w.push({ lv: "bad", c: "av", k: t("w_av") });
  (d.disks || []).forEach((k) => { if (k.health && !/^healthy$/i.test(k.health)) w.push({ lv: "bad", c: "disk", k: t("w_smart", k.health) }); });
  if (d.lastPatch) { const n = Math.floor((now - new Date(d.lastPatch)) / DAY); if (n >= 45) w.push({ lv: "mid", c: "patch", k: t("w_patch", n) }); }
  if (arr(d.pupd).length) w.push({ lv: "mid", c: "pupd", k: t("w_pupd", arr(d.pupd).length) });
  const rt = ((d.chg && d.chg.added) || []).filter((a) => RT_RE.test(a));
  if (rt.length) w.push({ lv: "mid", c: "rtool", k: t("w_rtool", rt.join(", ")) });
  return w;
}
const RT_RE = /anydesk|teamviewer|ultraviewer|splashtop|screenconnect|connectwise|remote ?utilities|supremo|ammyy|chrome remote/i;
const needsSetup = (p) => p.os === "windows" && !inv[p.ip];
const warnChips = (p) => {
  const w = warnsOf(p), chips = w.slice(0, 2).map((x) => `<span class="wchip ${x.lv}" title="${esc(x.k)}">${esc(x.k)}</span>`);
  const setup = needsSetup(p) && w.length < 2;
  if (needsSetup(p) && !setup) w.push({ k: t("w_setup_s") });
  if (w.length > 2) chips.push(`<span class="wchip more" title="${esc(w.slice(2).map((x) => x.k).join("\n"))}">+${w.length - 2}</span>`);
  if (setup) chips.push(`<button type="button" class="wchip act" data-info="${esc(p.ip)}">${t("w_setup")}</button>`);
  return chips.length ? `<div class="warns">${chips.join("")}</div>` : "";
};

function peerCard(p) {
  const custom = disp(p) !== p.name;
  return `<article class="peer ${p.online ? "" : "off"} ${isNew(p) ? "isnew" : ""}" draggable="true" data-ip="${esc(p.ip)}">
      <div class="peer-top">
        <span class="os">${esc(osLabel(p.os))}</span>
        <div style="min-width:0;flex:1"><div class="peer-name">${esc(disp(p))}${newTag(p)}</div>
          <div class="peer-ip">${esc(p.ip)}</div>${custom ? `<div class="peer-sub">${esc(p.name)}</div>` : ""}</div>
        <span class="st ${p.online ? "on" : ""}">${t(p.online ? "online" : "offline")}</span>
        <button class="ic" data-edit="${esc(p.ip)}" title="${t("edit")}" aria-label="${t("edit")}">${ic("edit")}</button>
      </div>
      <div class="peer-meta">${metaHtml(p)}</div>${warnChips(p)}
      ${labels[p.ip] && labels[p.ip].note ? `<div class="note">${esc(labels[p.ip].note)}</div>` : ""}
      <div class="peer-acts">
        <button class="peer-act go" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button>
        <button class="peer-act file" data-file="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"} title="${t("file")}">${ic("upload")}${t("file")}</button>
      </div>
    </article>`;
}

function ago(iso) {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso)) / 60000));
  return m < 60 ? t("ago_m", m) : m < 1440 ? t("ago_h", Math.round(m / 60)) : t("ago_d", Math.round(m / 1440));
}
function metaHtml(p) {
  if (!p.online) return p.lastSeen ? `<span>${t("seen")} ${esc(ago(p.lastSeen))}</span>` : "";
  const l = lat[p.ip];
  if (!l) return `<button class="lat" data-ping="${esc(p.ip)}">${t("test")}</button>`;
  if (l === "…") return `<span class="lat">…</span>`;
  if (!l.ok) return `<button class="lat bad" data-ping="${esc(p.ip)}">${t("no_reply")}</button>`;
  const ms = Math.round(+l.ms), cls = ms < 60 ? "good" : ms < 150 ? "mid" : "bad";
  return `<button class="lat ${cls}" data-ping="${esc(p.ip)}">${ms} ms · ${t(l.relay ? "relay" : "direct")}</button>`;
}
async function pingOne(ip) {
  lat[ip] = "…"; renderPeers();
  try { lat[ip] = await api("/api/pingpeer", { ip }); } catch { lat[ip] = { ok: false }; }
  renderPeers();
}
async function pingAll() {
  const on = peers.filter((p) => p.online && !lat[p.ip]);
  for (let i = 0; i < on.length; i += 3) await Promise.all(on.slice(i, i + 3).map((p) => pingOne(p.ip)));
}

function renderTree() {
  if (sel && sel !== "__none__" && !gById(sel)) sel = "";
  const row = (id, label, depth, color, hasKids, [o, a], isGroup) => `<div class="tnode ${sel === id && curView === "fleet" ? "sel" : ""}" role="button" tabindex="0" data-sel="${esc(id)}"${isGroup ? ` data-depth="${depth}"` : ""}${isGroup || id === "__none__" ? ` data-drop="${esc(id === "__none__" ? "" : id)}"` : ""} style="padding-left:${6 + depth * 16}px">
      ${isGroup ? `<span class="thdl" draggable="true" aria-hidden="true" title="${esc(t("g_drag"))}">${ic("grip")}</span>` : `<span class="thdl"></span>`}
      ${hasKids ? `<span class="tw ${tclosed.has(id) ? "closed" : ""}" data-tw="${esc(id)}">${ic("chev")}</span>` : `<span class="tw"></span>`}
      ${isGroup ? `<span class="gdot" style="background:${esc(color || "var(--t4)")}"></span>` : ic(id ? "inbox" : "grid")}
      <span class="tn">${esc(label)}</span><span class="tc"><b>${o}</b>/${a}</span>
      ${isGroup ? `<span class="tm" data-gmenu="${esc(id)}" title="${esc(t("g_edit"))}">${ic("dots")}</span>` : ""}</div>`;
  let html = "";
  const walk = (pid, d) => kids(pid).forEach((g) => {
    const k = kids(g.id).length > 0;
    html += row(g.id, g.name, d, gColor(g.id), k, countIn((p) => subtree(g.id).has(grpOf(p))), true);
    if (k && !tclosed.has(g.id)) walk(g.id, d + 1);
  });
  walk("", 0);
  if (peers.some((p) => !grpOf(p)) && groups.length) html += row("__none__", t("ungrouped"), 0, "", false, countIn((p) => !grpOf(p)), false);
  $("#groupTree").innerHTML = html;
}

function renderHeader() {
  const g = sel && sel !== "__none__" ? gById(sel) : null;
  $("#crumbs").innerHTML = g ? [`<button data-sel="">${esc(t("all"))}</button>`, ...pathOf(g.id).slice(0, -1).map((x) => `<span>›</span><button data-sel="${esc(x.id)}">${esc(x.name)}</button>`)].join("") : "";
  $("#fleetTitle").textContent = g ? g.name : sel === "__none__" ? t("ungrouped") : t("devices");
  const [o, a] = countIn(inSel);
  $("#fleetCount").textContent = t("n_dev", o, a);
  const box = $("#grpInfo");
  box.hidden = !g;
  if (!g) return;
  box.style.setProperty("--gc", gColor(g.id) || "var(--acc)");
  const tel = (g.phone || "").replace(/[^\d+]/g, "");
  box.innerHTML = (g.address ? `<span class="gi">${ic("pin")}${esc(g.address)}</span>` : "") +
    (g.contact || g.phone ? `<span class="gi">${ic("user")}${esc(g.contact || "")}${g.phone ? `${g.contact ? " · " : ""}<a href="tel:${esc(tel)}">${esc(g.phone)}</a>` : ""}</span>` : "") +
    (!g.address && !g.contact && !g.phone ? `<span class="gi fine">${esc(t("g_noinfo"))}</span>` : "") +
    `<span class="sp"></span><button class="primary" data-gadd="${esc(g.id)}">${ic("plus")}${esc(t("g_addpc"))}</button><button class="ghost" data-gsub="${esc(g.id)}">${ic("plus")}${esc(t("g_addsub"))}</button><button class="ghost" data-gmenu="${esc(g.id)}">${ic("edit")}${esc(t("g_edit"))}</button>`;
}

function renderPeers() {
  renderTree(); renderHeader();
  const q = ($("#peerSearch").value || "").toLowerCase();
  const match = (p) => { if (!q) return true; const d = inv[p.ip] || {}; return [disp(p), p.name, p.ip, (gById(grpOf(p)) || {}).name || "", d.user, d.model, d.manufacturer, d.serial, d.host, (d.lan || []).join(" ")].some((v) => String(v || "").toLowerCase().includes(q)); };
  const stOk = (p) => !stF || (stF === "on" ? p.online : stF === "off" ? !p.online : stF === "setup" ? needsSetup(p) : stF === "new" ? isNew(p) : needCare(p));
  const list = peers.filter((p) => inSel(p) && match(p) && stOk(p));
  if (!list.length) { $("#peerList").innerHTML = `<div class="empty">${t(peers.length ? "no_match" : "no_peers")}</div>`; return; }
  paintBulk();
  if (view === "table") { $("#peerList").innerHTML = peerTable(list); return; }
  const secs = [];
  if (sel === "__none__" || !groups.length) secs.push({ id: null, items: list });
  else {
    const base = sel || "";
    if (base) { const d = list.filter((p) => grpOf(p) === base); if (d.length) secs.push({ id: null, items: d }); }
    kids(base).forEach((g) => { const it = list.filter((p) => subtree(g.id).has(grpOf(p))); if (it.length) secs.push({ id: g.id, items: it }); });
    if (!base) { const u = list.filter((p) => !grpOf(p)); if (u.length) secs.push({ id: "__none__", items: u }); }
  }
  $("#peerList").innerHTML = secs.map((sec) => {
    const cards = `<div class="peers">${sec.items.map(peerCard).join("")}</div>`;
    if (sec.id === null) return cards;
    const g = gById(sec.id), key = sec.id, isClosed = closed.has(key) && !q;
    const on = sec.items.filter((p) => p.online).length;
    return `<section class="grp ${isClosed ? "closed" : ""}">
      <button class="grp-head" data-grp="${esc(key)}" aria-expanded="${!isClosed}"><span class="car">${ic("chev")}</span>${g ? `<span class="gdot" style="width:10px;height:10px;border-radius:3px;background:${esc(gColor(g.id) || "var(--t4)")}"></span>` : ""}<b>${esc(g ? g.name : t("ungrouped"))}</b><span class="cnt">${t("n_grp", on, sec.items.length)}</span></button>
      ${cards}</section>`;
  }).join("") + (groups.length ? `<p class="fine" style="margin-top:4px">${esc(t("drag_hint"))}</p>` : "");
}

// แถบสรุป: ออนไลน์ / ออฟไลน์ / ต้องดูแล (กดเพื่อกรอง)
let stF = "", view = ls("rd.view", "table");
function drawTopo() {
  const list = peers.filter(inSel);
  const on = list.filter((p) => p.online).length, need = list.filter(needCare).length, setup = list.filter(needsSetup).length;
  const chip = (k, n, lab, cls) => `<button type="button" class="fchip ${cls} ${stF === k ? "sel" : ""}" data-st="${k}">${cls === "c-on" || cls === "c-off" ? `<i></i>` : ""}${lab} <b>${n}</b></button>`;
  $("#sumBar").innerHTML = chip("", list.length, t("s_all"), "all") + chip("on", on, t("online_t"), "c-on") + chip("off", list.length - on, t("offline_t"), "c-off") + chip("warn", need, t("need_t"), "bad") + (setup ? chip("setup", setup, t("f_setup"), "acc") : "") + (list.some(isNew) ? chip("new", list.filter(isNew).length, "ใหม่", "c-new") : "");
  $$("#viewSeg [data-view]").forEach((b) => b.classList.toggle("on", b.dataset.view === view));
  const opts = [`<option value="">${esc(t("all"))} (${peers.length})</option>`];
  const walk = (pid, d) => kids(pid).forEach((g) => { opts.push(`<option value="${esc(g.id)}">${"\u00a0\u00a0".repeat(d)}${esc(g.name)} (${peers.filter((p) => subtree(g.id).has(grpOf(p))).length})</option>`); walk(g.id, d + 1); });
  walk("", 0);
  if (peers.some((p) => !grpOf(p))) opts.push(`<option value="__none__">${esc(t("ungrouped"))} (${peers.filter((p) => !grpOf(p)).length})</option>`);
  $("#gFilter").innerHTML = opts.join(""); $("#gFilter").value = sel || "";
}
$("#gFilter").addEventListener("change", (e) => selectGroup(e.target.value));
async function setGroups(ips, gid) {
  try { for (const ip of ips) { const l = labels[ip] || {}; labels = await api("/api/labels", { ip, name: l.name || "", groupId: gid, note: l.note || "" }); } toast(t("g_moved", ips.length, gid ? (gById(gid) || {}).name : t("ungrouped"))); }
  catch (e) { toast(e.message, true); }
  renderPeers(); drawTopo(); renderTree();
}
function paintBulk() {
  [...picked].forEach((ip) => { if (!peers.some((p) => p.ip === ip)) picked.delete(ip); });
  $("#bulkBar").hidden = !picked.size || view !== "table";
  $("#bulkN").textContent = t("bulk_n", picked.size);
  $("#bulkGroup").innerHTML = `<option value="" disabled selected>${esc(t("bulk_to"))}</option><option value="__none__">${esc(t("none_group"))}</option>` + groupOptions(new Set());
}
$("#peerList").addEventListener("change", (e) => {
  const pk = e.target.closest("[data-pick]"); if (pk) { pk.checked ? picked.add(pk.dataset.pick) : picked.delete(pk.dataset.pick); pk.closest("tr").classList.toggle("picked", pk.checked); return paintBulk(); }
  const pa = e.target.closest("[data-pickall]"); if (pa) { $$("#peerList [data-pick]").forEach((c) => { c.checked = pa.checked; pa.checked ? picked.add(c.dataset.pick) : picked.delete(c.dataset.pick); c.closest("tr").classList.toggle("picked", pa.checked); }); paintBulk(); }
});
$("#bulkMove").addEventListener("click", async () => { const v = $("#bulkGroup").value; if (!v) return $("#bulkGroup").focus(); const ips = [...picked]; picked.clear(); paintBulk(); await setGroups(ips, v === "__none__" ? "" : v); });
$("#bulkGroup").addEventListener("change", () => $("#bulkMove").click());
// เพิ่มหลายเครื่องเข้ากลุ่ม (จากแถบข้อมูลกลุ่ม)
let addG = "";
function openAddPc(gid) {
  addG = gid; const g = gById(gid); if (!g) return;
  $("#addTitle").textContent = t("g_addpc_t", g.name); $("#addQ").value = ""; paintAddPc(); $("#addDlg").showModal(); $("#addQ").focus();
}
function paintAddPc() {
  const q = $("#addQ").value.trim().toLowerCase(), inG = subtree(addG);
  const l = [...peers].filter((p) => !inG.has(grpOf(p))).filter((p) => !q || [disp(p), p.name, p.ip].some((v) => String(v).toLowerCase().includes(q))).sort((a, b) => disp(a).localeCompare(disp(b)));
  $("#addList").innerHTML = l.length ? l.map((p) => `<label class="addrow"><input type="checkbox" value="${esc(p.ip)}"><span class="sdot ${p.online ? "on" : ""}"></span><b>${esc(disp(p))}</b><small class="mono">${esc(p.ip)}</small><small>${esc(pathOf(grpOf(p)).map((x) => x.name).join(" / ") || t("ungrouped"))}</small></label>`).join("") : `<p class="fine">${t("g_addpc_none")}</p>`;
  addCount();
}
function addCount() { const n = $$("#addList input:checked").length; $("#addGo").disabled = !n; $("#addGo").textContent = n ? t("g_addpc_go", n) : t("g_addpc_pick"); }
$("#addQ").addEventListener("input", paintAddPc);
$("#addList").addEventListener("change", addCount);
$("#addGo").addEventListener("click", async () => { const ips = [...$$("#addList input:checked")].map((c) => c.value); if (!ips.length) return; $("#addDlg").close(); await setGroups(ips, addG); });
document.addEventListener("click", (e) => { const b = e.target.closest("[data-gadd]"); if (b) openAddPc(b.dataset.gadd); });
$("#bulkCancel").addEventListener("click", () => { picked.clear(); paintBulk(); renderPeers(); });
$("#sumBar").addEventListener("click", (e) => { const b = e.target.closest("[data-st]"); if (!b) return; stF = stF === b.dataset.st ? "" : b.dataset.st; renderPeers(); drawTopo(); });
$("#viewSeg").addEventListener("click", (e) => { const b = e.target.closest("[data-view]"); if (!b) return; view = b.dataset.view; lsSet("rd.view", view); renderPeers(); drawTopo(); });


const mgTag = (p) => (p.old && p.old.length ? `<span class="mgtag" title="${esc(p.old.map((o) => o.ip).join(", "))}">${t("mg_tag", p.old.length)}</span>` : "");
const goSplit = (p, cls) => { if (!p.online) cls = "ghost"; return `<span class="gosplit"><button class="${cls} sm" type="button" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button><button class="${cls} sm gocar" type="button" data-gomenu="${esc(p.ip)}" aria-label="${t("go_more")}" title="${t("go_more")}">${ic("chev")}</button></span>`; };
async function connect(target, label, mode) {
  markSeen(target);
  try { await api("/api/connect", { target, mode: mode || "" }); toast((mode === "file" ? t("go_file_open") : t("opening")) + (label || target)); loadLast(); }
  catch (e) { toast(e.message, true); }
}

// ---------- เครือข่าย (Omada) ----------
let rj = {}, netBrand = ls("rd.netbrand", "om"), rjSite = ls("rd.rjsite", ""), rjQ = "", rjDevF = "";
const rjSites = () => (rj.snap && rj.snap.sites) || [];
const rjDown = () => rjSites().flatMap((s) => s.devices.filter((d) => !d.online));
function netBadge() { const n = omDown().length + rjDown().length, nb = $("#nbNet"); nb.textContent = n || ""; nb.className = "nb" + (n ? "" : " n0"); }
let om = { snap: {} }, netSite = ls("rd.netsite", "");
const omSites = () => (om.snap && om.snap.sites) || [];
const omDown = () => omSites().flatMap((s) => s.devices.filter((d) => !d.online).map((d) => ({ ...d, site: s.name })));
async function loadOmada() {
  try { om = await api("/api/omada"); } catch { return; }
  const down = omDown(); netBadge();
  const b = $("#netBanner");
  if (down.length) { b.hidden = false; b.innerHTML = `${ic("alert")}<span><b>${esc(t("net_ban", down.length, down.slice(0, 3).map((d) => d.name).join(", ")))}</b></span><span class="sp"></span><a href="#" id="netBanGo">${t("net_go")} ›</a>`; $("#netBanGo").onclick = (e) => { e.preventDefault(); setView("net"); }; }
  else b.hidden = true;
  renderOmSet();
  if (curView === "today") renderOvStat();
  await loadOmHist();
  if (curView === "today") renderOvNet();
  if (curView === "net") renderNet();
}
function renderOmSet() {
  if (!$("#omEmail")) return;
  $$("#omSect [data-nns]").forEach((x) => (x.checked = !!(om.notify && om.notify[x.dataset.nns])));
  if (document.activeElement !== $("#omEmail")) $("#omEmail").value = om.email || "";
  if (document.activeElement !== $("#omCtrl")) $("#omCtrl").value = om.ctrl || "https://aps1-api-omada-essential-controller.tplinkcloud.com/";
  $("#omPw").placeholder = om.hasPw ? t("om_pw_keep") : "";
  const s = om.snap || {}, st = $("#omStat");
  st.className = "fine" + (s.err && (!s.at || s.errAt > s.at) ? " bad-t" : "");
  st.textContent = !om.email ? t("om_none") : s.err && (!s.at || s.errAt > s.at) ? t("om_err", s.err) : s.at ? t("om_ok", omSites().length, ago(new Date(s.at).toISOString())) : "";
}
$("#omSave").addEventListener("click", async () => {
  const b = $("#omSave"), txt = b.textContent; b.disabled = true; b.textContent = t("om_saving");
  try { om = await api("/api/omada", { email: $("#omEmail").value.trim(), password: $("#omPw").value, ctrl: $("#omCtrl").value.trim() }); $("#omPw").value = ""; await loadOmada(); }
  catch (e) { toast(e.message, true); }
  b.disabled = false; b.textContent = txt;
});
$("#omClear").addEventListener("click", async () => { try { await api("/api/omada", { clear: true }); toast(t("om_cleared")); loadOmada(); } catch (e) { toast(e.message, true); } });
$("#netReload").addEventListener("click", async () => { const b = $("#netReload"); b.disabled = true; if (netBrand === "rj" && rj.appid) { try { rj = await api("/api/ruijie", { refresh: true }); netBadge(); renderNet(); } catch (e) { toast(e.message, true); } b.disabled = false; return; } try { om = await api("/api/omada", { refresh: true }); await loadOmada(); } catch (e) { toast(e.message, true); } b.disabled = false; });
$("#netOpen").addEventListener("click", () => api("/api/open", { what: netBrand === "rj" && rj && rj.appid ? "ruijie" : "omada" }).catch((e) => toast(e.message, true)));
const fmtRate = (bps) => { const b = (bps || 0) * 8; return b >= 1e6 ? (b / 1e6).toFixed(1) + " Mbps" : b >= 1e3 ? Math.round(b / 1e3) + " kbps" : b + " bps"; };
const fmtBytes = (n) => { n = n || 0; return n >= 1e9 ? (n / 1e9).toFixed(1) + " GB" : n >= 1e6 ? Math.round(n / 1e6) + " MB" : n >= 1e3 ? Math.round(n / 1e3) + " KB" : n + " B"; };
const spdTxt = (m) => (m >= 1000 ? m / 1000 + "G" : m ? m + "M" : "");
const fmtSec = (s) => { s = s || 0; const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60); return d ? `${d} วัน ${h} ชม.` : h ? `${h} ชม. ${m} นาที` : `${m} นาที`; };
const devSvg = (ty) => ({ switch: '<rect x="-15" y="-7" width="30" height="14" rx="3"/><path d="M-9 0h3M-3 0h3M3 0h3M9 0h1"/>', ap: '<circle r="10"/><path d="M-5-3a7 7 0 0 1 10 0M-2.5 0a3.5 3.5 0 0 1 5 0"/><circle r="1.4" cy="3" fill="currentColor"/>', gateway: '<rect x="-13" y="-8" width="26" height="16" rx="4"/><path d="M-5 0h.01M1 0h.01"/>', router: '<path d="M-13 6a7 7 0 0 1 2-13.5a9 9 0 0 1 17 1a6.5 6.5 0 0 1 3 12.5z"/>', pc: '<rect x="-11" y="-9" width="22" height="14" rx="2"/><path d="M-5 9h10"/>' }[ty] || '<circle r="9"/>');
let netAnimated = false, netPrevK = {}, omHist = { events: [], days: {}, hours: {}, firstSeen: {} }, netTab = ls("rd.nettab", "ports"), netDev = "";
async function loadOmHist() { if (!omSites().some((s) => s.id === netSite) && omSites().length) netSite = (omSites().find((s) => s.devices.some((d) => !d.online)) || omSites()[0]).id; try { omHist = await api("/api/omadahist?site=" + encodeURIComponent(netSite)); } catch {} }
function netIssues(s) {
  const out = [], today = new Date().toDateString(), chk = (om.snap && om.snap.at) || Date.now(), evs = omHist.events || [];
  const lastEv = (kind, dev) => { const e = evs.filter((x) => x.kind === kind && x.dev === dev && x.site === s.name).sort((p, q) => q.at - p.at)[0]; return e ? e.at : 0; };
  s.devices.filter((d) => !d.online).forEach((d) => out.push({ lv: "bad", t: `${d.name} หลุด`, h: "เช็กไฟ / ปลั๊ก / สาย LAN", mac: d.mac, at: d.lastSeen || lastEv("down", d.name), al: "หลุดเมื่อ" }));
  s.devices.filter((d) => d.online && d.upSpeed && d.upSpeed < 1000).forEach((d) => out.push({ lv: "warn", t: `${d.name} ต่อแค่ ${d.upSpeed} Mbps`, h: `ต่อพอร์ต ${d.upPort || "?"} · ควรได้ 1G → เปลี่ยนสาย / เข้าหัว RJ45 ใหม่`, mac: d.mac, at: lastEv("slow", d.name), al: "พบเมื่อ" }));
  const downs = {}; (omHist.events || []).filter((e) => e.kind === "down" && e.site === s.name && new Date(e.at).toDateString() === today).forEach((e) => (downs[e.dev] = (downs[e.dev] || 0) + 1));
  Object.entries(downs).filter(([, n]) => n >= 2).forEach(([dev, n]) => { const dv = s.devices.find((x) => x.name === dev); out.push({ lv: "warn", t: `${dev} หลุด ${n} ครั้งวันนี้`, h: "หลุดบ่อย → เช็กปลั๊ก / UPS / สายต้นทาง", at: lastEv("down", dev), al: "ล่าสุด", mac: dv ? dv.mac : "" }); });
  s.devices.filter((d) => d.online && (d.cpu >= 85 || d.mem >= 90)).forEach((d) => out.push({ lv: "warn", t: `${d.name} ทำงานหนัก`, h: `CPU ${d.cpu}% · RAM ${d.mem}%`, mac: d.mac, at: chk, al: "ตรวจเมื่อ" }));
  const weak = (s.clients || []).filter((c) => c.wifi && c.rssi && c.rssi < -75 && c.rssi > -100);
  if (weak.length) out.push({ lv: "info", t: `สัญญาณ Wi-Fi อ่อน ${weak.length} เครื่อง`, h: weak.slice(0, 3).map((c) => `${c.name} (${c.rssi} dBm)`).join(", ") + (weak.length === 1 && weak[0].uptime ? ` · ต่อตั้งแต่ ${new Date(chk - weak[0].uptime * 1000).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" })}` : "") + " · อยู่ไกล AP", at: chk, al: "ตรวจเมื่อ", cmac: weak.length === 1 ? weak[0].mac : "", items: weak.map((c) => ({ mac: c.mac, name: `${c.name} ${c.rssi} dBm` })) });
  const fresh = (omHist.events || []).filter((e) => e.kind === "new" && e.site === s.name && Date.now() - e.at < 86400000);
  if (fresh.length) { const fc = fresh.length === 1 && (s.clients || []).find((c) => c.name === fresh[0].dev); out.push({ at: Math.max(...fresh.map((e) => e.at)), al: "เข้ามาเมื่อ", lv: "info", t: `เครื่องใหม่เข้าวง ${fresh.length} เครื่องใน 24 ชม.`, h: fresh.slice(0, 3).map((e) => e.dev).join(", "), cmac: fc ? fc.mac : "", items: fresh.map((e) => { const c = (s.clients || []).find((x) => x.name === e.dev); return c ? { mac: c.mac, name: e.dev } : null; }).filter(Boolean) }); }
  s.devices.filter((d) => d.upgrade).forEach((d) => out.push({ lv: "info", t: `${d.name} มีเฟิร์มแวร์ใหม่`, h: `ตอนนี้ ${d.fw || "-"} · อัปเดตในเว็บ Omada`, mac: d.mac }));
  return out;
}
function issTime(i) {
  if (!i.at) return "";
  const d = new Date(i.at), td = d.toDateString() === new Date().toDateString();
  const hm = d.toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
  return `<span class="istime" title="${esc(d.toLocaleString("th-TH"))}"><small>${esc(i.al || "")}</small><b>${td ? hm : d.toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hm}</b><small>${esc(ago(d.toISOString()))}</small></span>`;
}
function netHealth(s, iss) {
  let v = 100; iss.forEach((i) => (v -= i.lv === "bad" ? 25 : i.lv === "warn" ? 8 : 2));
  v = Math.max(0, Math.min(100, v));
  return { v, lab: v >= 90 ? "ดีมาก" : v >= 75 ? "ดี" : v >= 50 ? "พอใช้" : "ต้องแก้ด่วน", col: v >= 90 ? "#4ade80" : v >= 75 ? "#a3e635" : v >= 50 ? "#fbbf24" : "#f87171" };
}
function ringSvg(v, col) { const r = 46, c = 2 * Math.PI * r; return `<svg width="120" height="120" viewBox="0 0 120 120"><circle cx="60" cy="60" r="${r}" fill="none" stroke="#ffffff22" stroke-width="11"/><circle cx="60" cy="60" r="${r}" fill="none" stroke="${col}" stroke-width="11" stroke-linecap="round" style="--c:${c.toFixed(1)}" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - v / 100)).toFixed(1)}" transform="rotate(-90 60 60)"/><text x="60" y="66" text-anchor="middle" font-size="30" font-weight="700" fill="#fff">${v}</text></svg>`; }


// ---------- เครื่องมือผังที่ใช้ร่วม Omada / Ruijie ----------
const MAPS = {
  rt: { st: () => rtV, apply: () => rtApply(), fit: () => rtFit(), zoomAt: (f, x, y) => rtZoomAt(f, x, y), vp: "#rtvp", cv: "#rtcv", card: "#rjTopo" },
  om: { st: () => omV, apply: () => pzApply(omV), fit: () => pzFit(omV), zoomAt: (f, x, y) => pzZoomAt(omV, f, x, y), vp: "#omvp", cv: "#omcv", card: ".nmapc" },
};
const mapF = { st: "all", ty: "all" }, mapT = { ports: ls("rd.mports", "1") === "1", flow: ls("rd.mflow", "1") === "1" };
const NODE_SEL = ".rtn,.tcard";
function mapToolbar(kind, extra) {
  return `<label class="msrch"><svg class="ic2" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="${kind}Q" type="search" placeholder="ค้นหาอุปกรณ์ / IP / MAC" autocomplete="off" aria-label="ค้นหาอุปกรณ์ในผัง"><kbd>/</kbd></label>
    <button type="button" class="mtg ${mapT.ports ? "on" : ""}" data-mt="ports" aria-pressed="${mapT.ports}">พอร์ตบนเส้น</button>${kind === "om" ? `<button type="button" class="mtg ${mapT.flow ? "on" : ""}" data-mt="flow" aria-pressed="${mapT.flow}">ทราฟฟิกวิ่ง</button>` : ""}${extra || ""}<button type="button" class="mtg" data-mt="png" title="บันทึกผังเป็นรูป">${ic("download")}PNG</button>`;
}
function mapOverlay(kind, counts) {
  const c = counts || {}, chip = (k, v, lab, n) => `<button type="button" class="mchip ${mapF[k] === v ? "on" : ""}" data-mf="${k}:${v}" aria-pressed="${mapF[k] === v}">${lab}${n != null ? ` <b>${n}</b>` : ""}</button>`;
  return `<div class="mov tl" role="group" aria-label="กรองผัง">${chip("st", "all", "ทั้งหมด")}${chip("st", "bad", "มีปัญหา", c.bad || 0)}${chip("st", "off", "หลุด", c.off || 0)}<span class="msep"></span>${chip("ty", "all", "ทุกประเภท")}${c.gw ? chip("ty", "gateway", "เราเตอร์", c.gw) : ""}${c.sw ? chip("ty", "switch", "Switch", c.sw) : ""}${c.ap ? chip("ty", "ap", "AP", c.ap) : ""}</div>
    <div class="mov bl"><div class="mlg"><span><i></i>ปกติ</span><span><i class="m"></i>${kind === "om" ? "ช้ากว่า 1G" : "สัญญาณอ่อน"}</span><span><i class="w"></i>หลุด</span>${kind === "om" ? `<span><i class="f"></i>มีข้อมูลวิ่ง</span>` : ""}</div></div>
    <div class="mov br"><div class="mmini" id="${kind}Mini" title="แผนที่ย่อ · กดเพื่อไปที่จุดนั้น"></div><div class="mzm" role="group" aria-label="ย่อขยายผัง"><button type="button" data-mz="+" aria-label="ขยาย" title="ขยาย">${ic("plus")}</button><button type="button" data-mz="1" class="pc" id="${kind}Zl2" title="กลับ 100%">100%</button><button type="button" data-mz="-" aria-label="ย่อ" title="ย่อ">${ic("minus")}</button><button type="button" data-mz="fit" aria-label="พอดีจอ" title="พอดีจอ">${ic("grid")}</button><button type="button" data-mz="full" aria-label="เต็มจอ" title="เต็มจอ / ออก (Esc)">${ic("ext")}</button></div></div>`;
}
function mapKindOf(el) { return el.closest("#rtvp,#rjTopo") ? "rt" : el.closest("#omvp,.nmapc") ? "om" : ""; }
function mapClasses(kind) { const vp = $(MAPS[kind].vp); if (!vp) return; vp.classList.toggle("noports", !mapT.ports); vp.classList.toggle("noflow", !mapT.flow); vp.dataset.fst = mapF.st; vp.dataset.fty = mapF.ty; }
function mmUpdate(kind) {
  const m = MAPS[kind], mm = $(`#${kind}Mini`), cv = $(m.cv), vp = $(m.vp); if (!mm || !cv || !vp) return; const z = $(`#${kind}Zl2`), st = m.st(); if (z) z.textContent = Math.round(st.k * 100) + "%";
  const W = cv.offsetWidth || 1, H = cv.offsetHeight || 1, MW = mm.clientWidth, MH = mm.clientHeight, s = Math.min((MW - 8) / W, (MH - 8) / H), ox = (MW - W * s) / 2, oy = (MH - H * s) / 2;
  if (mm.dataset.sig !== `${W}x${H}x${cv.childElementCount}`) { mm.dataset.sig = `${W}x${H}x${cv.childElementCount}`; mm.innerHTML = [...cv.querySelectorAll(NODE_SEL)].map((n) => `<i class="${/\boff\b/.test(n.className) ? "b" : /\b(warn|slow|part)\b/.test(n.className) ? "w" : ""}" style="left:${ox + n.offsetLeft * s}px;top:${oy + n.offsetTop * s}px;width:${Math.max(2, n.offsetWidth * s)}px;height:${Math.max(2, n.offsetHeight * s)}px"></i>`).join("") + `<span class="win"></span>`; mm.dataset.s = s; mm.dataset.ox = ox; mm.dataset.oy = oy; }
  const r = vp.getBoundingClientRect(), w = mm.querySelector(".win"); if (w) Object.assign(w.style, { left: ox + (-st.x / st.k) * s + "px", top: oy + (-st.y / st.k) * s + "px", width: (r.width / st.k) * s + "px", height: (r.height / st.k) * s + "px" });
}
function mmJump(kind, e) { const m = MAPS[kind], mm = $(`#${kind}Mini`), vp = $(m.vp); if (!mm || !vp) return; const b = mm.getBoundingClientRect(), s = +mm.dataset.s || 1, cx = (e.clientX - b.left - +mm.dataset.ox) / s, cy = (e.clientY - b.top - +mm.dataset.oy) / s, r = vp.getBoundingClientRect(), st = m.st(); st.x = r.width / 2 - cx * st.k; st.y = r.height / 2 - cy * st.k; m.apply(); }
function mapFocusEl(kind, el) { const m = MAPS[kind], vp = $(m.vp); if (!vp || !el) return; const r = vp.getBoundingClientRect(), st = m.st(); st.k = Math.max(st.k, 0.9); st.x = r.width / 2 - (el.offsetLeft + el.offsetWidth / 2) * st.k; st.y = r.height / 2 - (el.offsetTop + el.offsetHeight / 2) * st.k; m.apply(); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1600); }
async function mapPng(kind) {
  const m = MAPS[kind], cv = $(m.cv); if (!cv) return; const W = cv.offsetWidth + 40, H = cv.offsetHeight + 40, cs = getComputedStyle(document.documentElement), v = (x) => cs.getPropertyValue(x).trim() || "#888";
  const esc2 = (t) => String(t).replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" })[c]);
  let out = `<rect width="${W}" height="${H}" fill="${v("--s1")}"/><g transform="translate(20,20)">`;
  cv.querySelectorAll("svg path").forEach((p) => { const st = getComputedStyle(p); if (st.display === "none" || st.visibility === "hidden" || p.closest(".rti,.tic,.rtl,.tlab")) return; out += `<path d="${p.getAttribute("d")}" fill="none" stroke="${st.stroke}" stroke-width="${st.strokeWidth}" stroke-dasharray="${st.strokeDasharray === "none" ? "" : st.strokeDasharray}"/>`; });
  cv.querySelectorAll(".rtl,.tlab").forEach((l) => { if (getComputedStyle(l).display === "none") return; out += `<rect x="${l.offsetLeft}" y="${l.offsetTop}" width="${l.offsetWidth}" height="${l.offsetHeight}" rx="4" fill="${v("--s1")}" stroke="${v("--line2")}"/><text x="${l.offsetLeft + 5}" y="${l.offsetTop + l.offsetHeight - 5}" font-family="monospace" font-size="11" fill="${v("--t2")}">${esc2(l.textContent.trim())}</text>`; });
  cv.querySelectorAll(NODE_SEL).forEach((n) => { const st = getComputedStyle(n), b = n.querySelector("b"), sm = n.querySelector("small"); out += `<rect x="${n.offsetLeft}" y="${n.offsetTop}" width="${n.offsetWidth}" height="${n.offsetHeight}" rx="12" fill="${st.backgroundColor}" stroke="${st.borderColor}"/>`; if (b) out += `<text x="${n.offsetLeft + 14}" y="${n.offsetTop + n.offsetHeight / 2 - 2}" font-family="sans-serif" font-size="13" font-weight="600" fill="${v("--t1")}">${esc2(b.textContent)}</text>`; if (sm) out += `<text x="${n.offsetLeft + 14}" y="${n.offsetTop + n.offsetHeight / 2 + 15}" font-family="sans-serif" font-size="11" fill="${v("--t3")}">${esc2(sm.textContent.slice(0, 40))}</text>`; const d = n.querySelector(".rtst,.tdot"); if (d) out += `<circle cx="${n.offsetLeft + n.offsetWidth - 2}" cy="${n.offsetTop + 2}" r="6" fill="${getComputedStyle(d).backgroundColor}"/>`; });
  out += "</g>";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">${out}</svg>`, img = new Image(), url = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  img.onload = () => { const c = document.createElement("canvas"); c.width = W * 2; c.height = H * 2; const g = c.getContext("2d"); g.scale(2, 2); g.drawImage(img, 0, 0); URL.revokeObjectURL(url); c.toBlob((bl) => { const a = document.createElement("a"); a.href = URL.createObjectURL(bl); a.download = `ผังเครือข่าย-${kind === "om" ? "Omada" : "Ruijie"}-${new Date().toISOString().slice(0, 10)}.png`; document.body.appendChild(a); a.click(); a.remove(); toast("บันทึกรูปผังแล้ว"); }, "image/png"); };
  img.onerror = () => toast("บันทึกรูปไม่ได้", true); img.src = url;
}
function mapToggleFull(kind) { const card = $(MAPS[kind].card); if (!card) return; const on = !card.classList.contains("mapfull"); card.classList.toggle("mapfull", on); if (kind === "rt") rtFull = on; else omFull = on; requestAnimationFrame(() => { MAPS[kind].fit(); mmUpdate(kind); }); }
document.addEventListener("click", (e) => {
  const t = e.target; const kind = mapKindOf(t); if (!kind) return;
  const mf = t.closest("[data-mf]"); if (mf) { const [k, v] = mf.dataset.mf.split(":"); mapF[k] = v; mf.parentElement.querySelectorAll(`[data-mf^="${k}:"]`).forEach((b) => { const on = b === mf; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); return mapClasses(kind); }
  const mt = t.closest("[data-mt]"); if (mt) { const k = mt.dataset.mt; if (k === "png") return mapPng(kind); mapT[k] = !mapT[k]; lsSet(k === "ports" ? "rd.mports" : "rd.mflow", mapT[k] ? "1" : "0"); mt.classList.toggle("on", mapT[k]); mt.setAttribute("aria-pressed", mapT[k]); return mapClasses(kind); }
  const mz = t.closest("[data-mz]"); if (mz) { const v = mz.dataset.mz, m = MAPS[kind], vp = $(m.vp); if (!vp) return; const r = vp.getBoundingClientRect(), st = m.st();
    if (v === "fit") return m.fit(); if (v === "full") return mapToggleFull(kind); if (v === "1") return m.zoomAt(1 / st.k, r.width / 2, r.height / 2); return m.zoomAt(v === "+" ? 1.2 : 1 / 1.2, r.width / 2, r.height / 2); }
  if (t.closest(".mmini")) { e.stopPropagation(); return mmJump(kind, e); }
}, true);
document.addEventListener("click", (e) => { const g = e.target.closest("[data-mapgo]"); if (!g) return; e.stopPropagation(); e.preventDefault(); const [k, id] = g.dataset.mapgo.split(/:(.*)/s);
  if (k === "om") { const el = $(`#omcv [data-netdev="${CSS.escape(id)}"]`); if (el) { mapScroll("#omvp"); mapFocusEl("om", el); } return; }
  mapScroll("#rtvp"); if (!rtFocus(id)) { const s = rjSites().find((x) => String(x.id) === rjSite); const f = s && rtFind(rjTopoOf(s), id); if (f && f.par) { rtX.add(f.par.sn || ""); renderRj(); requestAnimationFrame(() => rtFocus(id)); } } }, true);
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") { const f = document.querySelector(".mapfull"); if (f) { const k = f.id === "rjTopo" ? "rt" : "om"; mapToggleFull(k); } }
  if (e.key === "/" && !/INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || "") && curView === "net") { const q = $("#rtQ") || $("#omQ"); if (q && q.offsetParent) { e.preventDefault(); q.focus(); } }
});
document.addEventListener("change", (e) => {
  const q = e.target.closest("#omQ,#rtQ"); if (!q) return; const v = q.value.trim().toLowerCase(); if (!v) return; const kind = q.id === "omQ" ? "om" : "rt";
  if (kind === "om") { const s = curSite(); const d = s && s.devices.find((x) => x.name.toLowerCase() === v) || (s && s.devices.find((x) => [x.name, x.ip, x.mac].join(" ").toLowerCase().includes(v))); const el = d && $(`#omcv [data-netdev="${CSS.escape(d.mac)}"]`); if (!el) return toast("ไม่พบอุปกรณ์", true); return mapFocusEl("om", el); }
  const s = rjSites().find((x) => String(x.id) === rjSite); const d = s && (s.devices.find((x) => x.name.toLowerCase() === v) || s.devices.find((x) => [x.name, x.ip, x.mac, x.sn].join(" ").toLowerCase().includes(v))); if (!d) return toast("ไม่พบอุปกรณ์", true);
  if (!rtFocus(d.sn)) { const f = rtFind(rjTopoOf(s), d.sn); if (f && f.par) { rtX.add(f.par.sn || ""); setTimeout(() => { renderRj(); requestAnimationFrame(() => rtFocus(d.sn)); }, 0); } }
});

// ---------- ลากเลื่อน/ซูม ใช้ร่วม (ผัง Omada) ----------
function pzApply(st) { const cv = $(st.cv), z = $(st.lbl); if (cv) cv.style.transform = `translate(${st.x}px,${st.y}px) scale(${st.k})`; if (z) z.textContent = Math.round(st.k * 100) + "%"; mmUpdate("om"); }
function pzFit(st) { const vp = $(st.vp), cv = $(st.cv); if (!vp || !cv) return; const W = cv.offsetWidth, H = cv.offsetHeight, r = vp.getBoundingClientRect(), T = 64, B = 56; const k = Math.min(1, Math.max(0.5, Math.min((r.width - 32) / W, (r.height - T - B) / H))); st.k = k; st.x = W * k <= r.width ? (r.width - W * k) / 2 : 16; st.y = T + Math.max(0, (r.height - T - B - H * k) / 2); pzApply(st); }
function pzZoomAt(st, f, cx, cy) { const k = Math.min(2.5, Math.max(0.3, st.k * f)); st.x = cx - ((cx - st.x) * k) / st.k; st.y = cy - ((cy - st.y) * k) / st.k; st.k = k; pzApply(st); }
function pzWire(st) {
  const vp = $(st.vp); if (!vp || vp.dataset.pz) return; vp.dataset.pz = "1"; vp.addEventListener("scroll", () => { vp.scrollTop = 0; vp.scrollLeft = 0; }); let drag = null; const pts = new Map(); let pinch = 0;
  vp.addEventListener("pointerdown", (e) => { if ((e.button !== 0 && e.pointerType === "mouse") || e.target.closest(".mov")) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); drag = { x: e.clientX, y: e.clientY, ox: st.x, oy: st.y, moved: false }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } });
  vp.addEventListener("pointermove", (e) => { if (!drag || !pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = vp.getBoundingClientRect(); if (pinch) pzZoomAt(st, d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch = d; drag.moved = true; return; }
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y; if (!drag.moved && Math.hypot(dx, dy) < 5) return;
    if (!drag.moved) { drag.moved = true; vp.setPointerCapture(e.pointerId); vp.classList.add("drag"); }
    st.x = drag.ox + dx; st.y = drag.oy + dy; pzApply(st); });
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size && drag) { vp.classList.remove("drag"); if (drag.moved) vp.dataset.justDragged = "1"; drag = null; } };
  vp.addEventListener("pointerup", up); vp.addEventListener("pointercancel", up);
  vp.addEventListener("click", (e) => { if (vp.dataset.justDragged) { delete vp.dataset.justDragged; e.stopPropagation(); e.preventDefault(); } }, true);
  vp.addEventListener("wheel", (e) => { e.preventDefault(); const r = vp.getBoundingClientRect(); pzZoomAt(st, Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
  vp.addEventListener("selectstart", (e) => e.preventDefault());
}
let omV = { k: 1, x: 16, y: 76, site: "", fit: false, vp: "#omvp", cv: "#omcv", lbl: "#omZl" }, omFull = false;
function topoSvg(site) {
  const byMac = Object.fromEntries(site.devices.map((d) => [d.mac, d]));
  const placed = new Set();
  const mark = (n) => { placed.add(n.mac); (n.kids || []).forEach(mark); };
  (site.tree || []).forEach(mark);
  const top = { mac: "__router", kids: [...(site.tree || []), ...site.devices.filter((d) => !placed.has(d.mac)).map((d) => ({ mac: d.mac }))] };
  const W = 272, H = 128, CW = 244, CH = 58, PAD = 16; let leaf = 0; const nodes = [], links = [];
  const lay = (n, depth) => {
    const kids = n.kids || []; let x;
    if (!kids.length) x = leaf++ * W; else { const xs = kids.map((k) => lay(k, depth + 1)); x = (xs[0] + xs[xs.length - 1]) / 2; kids.forEach((k, i) => links.push({ x1: x, y1: depth * H, x2: xs[i], y2: (depth + 1) * H, k })); }
    nodes.push({ n, x, y: depth * H }); return x;
  };
  lay(top, 0);
  const ox = CW / 2 + PAD, w = Math.max(leaf, 1) * W - (W - CW) + PAD * 2, h = Math.max(...nodes.map((n) => n.y)) + CH + PAD * 2;
  let L = "", labs = "";
  links.forEach(({ x1, y1, x2, y2, k }) => {
    const d = byMac[k.mac], down = d && !d.online, slow = d && d.online && k.speed && k.speed < 1000, cls = down ? "down" : slow ? "slow" : "";
    const ax = x1 + ox, ay = y1 + PAD + CH, bx = x2 + ox, by = y2 + PAD, my = (ay + by) / 2;
    const path = `M${ax} ${ay}V${my}H${bx}V${by}`, busy = !down && (k.rx || k.tx) > 0;
    const cdv = byMac[k.mac] || {}, lab = [cdv.upPort ? `พอร์ต ${cdv.upPort}${cdv.upOwn ? ` ↔ ${cdv.upOwn}` : ""}` : k.port && `พอร์ต ${k.port}`, down ? "หลุด" : k.speed && spdTxt(k.speed)].filter(Boolean).join(" · ");
    L += `<path d="${path}" class="tl ${cls}"/>${busy ? `<path d="${path}" class="tl flow ${cls}"/>` : ""}`;
    if (lab) labs += `<span class="tlab ${cls}" style="left:${ax === bx ? ax + 8 : bx + 8}px;top:${ax === bx ? my - 10 : (my + by) / 2 - 10}px" title="${esc(busy ? `↓${fmtRate(k.tx)} ↑${fmtRate(k.rx)}` : "")}">${esc(lab)}</span>`;
  });
  const N = nodes.map(({ n, x, y }) => {
    const pos = `style="left:${x + ox - CW / 2}px;top:${y + PAD}px;width:${CW}px;height:${CH}px"`;
    if (n.mac === "__router") return `<div class="tcard t-out on" ${pos}><span class="tic"><svg viewBox="-17 -17 34 34" aria-hidden="true">${devSvg("router")}</svg></span><span class="ttx"><b>เราเตอร์ / เน็ต</b><small class="mono">${site.wan && (site.wan[0] || site.wan[1]) ? `↓${fmtRate(site.wan[0])} ↑${fmtRate(site.wan[1])}` : "ไม่ใช่อุปกรณ์ Omada"}</small></span><i class="tdot"></i></div>`;
    const d = byMac[n.mac] || { name: n.mac, online: false, type: "" }, slow = d.online && d.upSpeed && d.upSpeed < 1000;
    const sub = d.online ? (d.type === "ap" ? `${d.clients} เครื่อง${(d.radios || [])[0] ? ` · ช่อง ${d.radios.map((r) => r.ch).join("/")}` : ""}` : `${d.clients ? d.clients + " เครื่อง · " : ""}CPU ${d.cpu}%`) : `หลุด ${d.lastSeen ? ago(new Date(d.lastSeen).toISOString()) : ""}`;
    return `<button type="button" class="tcard t-${esc(d.type || "dev")} ${d.online ? (slow ? "slow" : "on") : "off"}" ${pos} data-netdev="${esc(n.mac)}" title="${esc(d.name)} · ${esc(d.ip || "")}"><span class="tic"><svg viewBox="-17 -17 34 34" aria-hidden="true">${devSvg(d.type)}</svg></span><span class="ttx"><b>${esc(d.name)}</b><small>${esc(sub)}</small></span><i class="tdot"></i></button>`; }).join("");
  return `<div class="ntopo2" style="width:${w}px;height:${h}px"><svg class="ntlinks" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" aria-hidden="true">${L}</svg>${labs}${N}</div>`;
}
const sigBars = (rssi) => { const n = rssi >= -55 ? 4 : rssi >= -65 ? 3 : rssi >= -75 ? 2 : 1; return `<span class="sig">${[0, 1, 2, 3].map((i) => `<i class="${i < n ? "on" : ""}" style="height:${4 + i * 2}px"></i>`).join("")}</span>`; };
function portGrid(d) {
  return `<div class="ports">${(d.ports || []).map((p) => { const c = !p.up ? "" : p.speed >= 1000 ? "g" : "m"; const tip = [`พอร์ต ${p.port}${p.name ? " · " + p.name : ""}`, p.up ? `${p.speed} Mbps` : "ไม่ได้ต่อ", p.peer && `ต่อ: ${p.peer}`, p.poe && `PoE ${p.poe.toFixed(1)} W`, p.up && `ข้อมูล ↓${fmtBytes(p.tx)} ↑${fmtBytes(p.rx)}`].filter(Boolean).join("\n");
    return `<div class="pt ${c}" title="${esc(tip)}" data-nport="${esc(d.mac)}|${p.port}"><b>${p.port}</b><small>${p.up ? spdTxt(p.speed) : "—"}</small>${p.poe ? `<span class="poe">${ic("bolt")}</span>` : ""}${p.peer ? `<em>${esc(p.peer)}</em>` : ""}</div>`; }).join("") || `<p class="fine">ยังไม่มีข้อมูลพอร์ต</p>`}</div>`;
}
function netTabBody(s) {
  if (netTab === "ports") return s.devices.filter((d) => d.type === "switch").map((d) => `<div class="swb"><div class="swh"><span class="sdot ${d.online ? "on" : ""}"></span><b>${esc(d.name)}</b><span class="fine">${esc(d.model)} · ${esc(d.ip)}</span><span class="sp"></span><span class="fine">ใช้ ${(d.ports || []).filter((p) => p.up).length}/${(d.ports || []).length} พอร์ต${d.poeW ? ` · PoE ${d.poeW.toFixed(1)} W` : ""} · CPU ${d.cpu}% · RAM ${d.mem}%</span></div>${portGrid(d)}</div>`).join("") + `<div class="lg2"><span><i class="g"></i>1G+</span><span><i class="m"></i>ช้ากว่า 1G</span><span><i></i>ว่าง</span><span>${ic("bolt")} จ่ายไฟ PoE</span><span class="fine">ชี้ที่พอร์ตเพื่อดูรายละเอียด</span></div>`;
  if (netTab === "aps") return `<div class="apgrid">${s.devices.filter((d) => d.type === "ap").map((d) => { const cs = (s.clients || []).filter((c) => c.wifi && c.via === d.name);
    return `<div class="apc ${d.online ? "" : "down"}" data-netdev="${esc(d.mac)}"><div class="aph"><span class="apic">${ic("wifi")}</span><div><b>${esc(d.name)}</b><small>${esc(d.model)} · ${esc(d.ip)}</small></div><span class="sp"></span><b class="big">${d.online ? cs.length : "—"}</b><small>เครื่อง</small></div>
      <div class="radios">${(d.radios || []).map((r) => `<span class="rad ${r.on ? "" : "off"}">${r.band} · ช่อง ${r.ch}${r.power ? ` · ${r.power} dBm` : ""}</span>`).join("") || `<span class="fine">${d.online ? "" : "หลุดอยู่"}</span>`}</div>
      <div class="fine">ต่อ ${d.upPort ? `พอร์ต ${d.upPort}${d.upOwn ? ` ↔ ${d.upOwn}` : ""}` : "—"}${d.upSpeed ? ` · <span class="${d.upSpeed < 1000 ? "warn-t" : ""}">${spdTxt(d.upSpeed)}</span>` : ""} · ${d.online ? "ออนไลน์ " + esc(d.uptime || "") : ""}</div></div>`; }).join("") || `<p class="fine">ไม่มี AP</p>`}</div>`;
  if (netTab === "clients") { const q = (ls("rd.netq", "") || "").toLowerCase(), f = ls("rd.netcf", "all");
    const rows = (s.clients || []).filter((c) => (f === "all" || (f === "wifi") === c.wifi) && (!q || [c.name, c.ip, c.mac, c.via, c.ssid].join(" ").toLowerCase().includes(q))).sort((a, b) => b.down + b.up - (a.down + a.up));
    const rd = (c) => peers.find((p) => inv[p.ip] && (inv[p.ip].host || "").toLowerCase() === (c.name || "").toLowerCase());
    return `<div class="clbar"><div class="seg sm" id="netCf">${[["all", `ทั้งหมด ${(s.clients || []).length}`], ["wire", `สาย ${(s.clients || []).filter((c) => !c.wifi).length}`], ["wifi", `Wi-Fi ${(s.clients || []).filter((c) => c.wifi).length}`]].map(([k, l]) => `<button type="button" data-cf="${k}" class="${f === k ? "on" : ""}">${l}</button>`).join("")}</div><input id="netQ" type="search" placeholder="ค้นหา ชื่อ / IP / MAC" value="${esc(q)}"></div>
      <table class="ptable nct"><thead><tr><th>เครื่อง</th><th>ต่อผ่าน</th><th>สัญญาณ / ความเร็ว</th><th>ใช้ข้อมูล</th><th>ต่อมาแล้ว</th><th></th></tr></thead><tbody>${rows.map((c) => { const p = rd(c);
      return `<tr class="clk" data-ncl="${esc(c.mac)}"><td><b>${esc(c.name)}</b><small class="mono">${esc([c.ip, c.mac].filter(Boolean).join(" · "))}</small></td><td>${c.wifi ? `${ic("wifi")} ${esc(c.via)}${c.ssid ? ` · ${esc(c.ssid)}` : ""}` : `${ic("lan")} ${esc(c.via)}${c.port ? ` · พอร์ต ${c.port}` : ""}`}</td>
        <td>${c.wifi ? `${sigBars(c.rssi)} ${c.rssi} dBm${c.rate ? ` · ${c.rate} Mbps` : ""}${c.ch ? ` · ช่อง ${c.ch}` : ""}` : "สาย"}</td><td>↓${fmtBytes(c.down)} ↑${fmtBytes(c.up)}</td><td>${fmtSec(c.uptime)}</td><td>${p ? `<button class="primary sm" type="button" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button>` : ""}</td></tr>`; }).join("") || `<tr><td colspan="6" class="fine">ไม่พบ</td></tr>`}</tbody></table>`; }
  if (netTab === "hist") { const ev = (omHist.events || []).filter((e) => e.site === s.name);
    const lab = { down: ["bad", "หลุด"], up: ["ok", "กลับมาออนไลน์"], slow: ["warn", "ลิงก์ช้าลง"], fast: ["ok", "ลิงก์เร็วขึ้น"], new: ["info", "เครื่องใหม่เข้าวง"] };
    return `<div class="evs">${ev.map((e) => { const [c, l] = lab[e.kind] || ["info", e.kind]; const dv = s.devices.find((x) => x.name === e.dev), cc = (s.clients || []).find((x) => x.name === e.dev); return `<div class="ev ${dv || cc ? "clk" : ""}" ${dv ? `data-ndev="${esc(dv.mac)}"` : cc ? `data-ncl="${esc(cc.mac)}"` : ""}><span class="fine">${new Date(e.at).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</span><i class="evd ${c}"></i><span><b>${esc(e.dev)}</b> ${l}${e.kind === "up" && e.note ? ` · หลุดไป ${fmtSec(+e.note)}` : ""}${(e.kind === "slow" || e.kind === "fast") && e.note ? ` · ${esc(e.note)} Mbps` : ""}${e.kind === "new" && e.note ? ` · ผ่าน ${esc(e.note)}` : ""}</span></div>`; }).join("") || `<p class="fine" style="padding:12px 0">ยังไม่มีเหตุการณ์ — แอปเริ่มบันทึกตั้งแต่เปิดใช้</p>`}</div>`; }
  if (netTab === "fw") return `<table class="ptable"><thead><tr><th>อุปกรณ์</th><th>รุ่น</th><th>เฟิร์มแวร์</th><th>สถานะ</th></tr></thead><tbody>${s.devices.map((d) => `<tr><td><b>${esc(d.name)}</b></td><td>${esc(d.model)}</td><td class="mono">${esc(d.fw || "—")}</td><td>${d.upgrade ? `<span class="wchip mid">มีเวอร์ชันใหม่</span>` : `<span class="wchip ok">ล่าสุดแล้ว</span>`}</td></tr>`).join("")}</tbody></table>`;
  return "";
}
function uptimeCard(s) {
  const days = []; for (let i = 29; i >= 0; i--) { const d = new Date(Date.now() - i * 86400000); days.push(d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")); }
  const rows = s.devices.map((d) => { let on = 0, all = 0; const cells = days.map((day) => { const v = (omHist.days || {})[day + "|" + d.mac]; if (!v) return `<i class="na"></i>`; on += v[0]; all += v[1]; const r = v[0] / v[1]; return `<i class="${r >= 0.999 ? "" : r >= 0.95 ? "p" : "d"}" title="${day} · ${(r * 100).toFixed(1)}%"></i>`; }).join("");
    return `<div class="upr clk" data-ndev="${esc(d.mac)}"><b>${esc(d.name)}</b><div class="ubar">${cells}</div><span>${all ? ((on / all) * 100).toFixed(1) + "%" : "—"}</span></div>`; }).join("");
  return `<section class="pcard"><div class="pc-h"><h3>${ic("clock")} Uptime 30 วัน</h3><div class="lg2"><span><i class="g"></i>ปกติ</span><span><i class="m"></i>สะดุด</span><span><i class="b"></i>ดับนาน</span></div></div><div class="uprs">${rows}</div></section>`;
}
function topCard(s) {
  const top = (s.clients || []).slice().sort((a, b) => b.down + b.up - (a.down + a.up)).slice(0, 5), mx = top[0] ? top[0].down + top[0].up : 1;
  return `<section class="pcard"><div class="pc-h"><h3>${ic("flame")} ใช้เน็ตมากสุด</h3><span class="fine">ตั้งแต่ต่อรอบนี้</span></div><div class="tops">${top.map((c) => `<div class="topr clk" data-ncl="${esc(c.mac)}"><span>${esc(c.name)}</span><div class="kbar"><i style="width:${Math.max(2, ((c.down + c.up) / mx) * 100)}%"></i></div><span class="mono">${fmtBytes(c.down + c.up)}</span></div>`).join("") || `<p class="fine">ยังไม่มีเครื่องต่อ</p>`}</div></section>`;
}
function heatCard() {
  const now = new Date(), cells = []; let mx = 1;
  for (let i = 23; i >= 0; i--) { const d = new Date(now - i * 3600000), k = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")} ${String(d.getHours()).padStart(2, "0")}`, v = (omHist.hours || {})[k]; const n = v ? v[0] + v[1] : 0; mx = Math.max(mx, n); cells.push({ h: d.getHours(), n }); }
  return `<section class="pcard"><div class="pc-h"><h3>${ic("pulse")} ใช้เน็ต 24 ชม.</h3><span class="fine">วัดที่พอร์ตต่อเราเตอร์ (ประมาณ)</span></div><div class="heat">${cells.map((c) => `<i style="background:rgba(59,108,255,${(0.07 + (c.n / mx) * 0.88).toFixed(2)})" title="${c.h}:00 · ${fmtBytes(c.n)}"></i>`).join("")}</div><div class="fine heatax"><span>24 ชม.ก่อน</span><span>12 ชม.</span><span>ตอนนี้</span></div></section>`;
}
function renderNet() {
  const omOn = !!om.email, rjOn = !!(rj && rj.appid);
  if (!omOn && rjOn) netBrand = "rj"; else if (!rjOn) netBrand = "om";
  const nbr = $("#netBrand"); nbr.hidden = !(omOn && rjOn);
  if (omOn && rjOn) { const dOm = omDown().length, dRj = rjDown().length; nbr.innerHTML = [["om", "Omada", dOm], ["rj", "Ruijie", dRj]].map(([k, l, d]) => `<button type="button" data-netbrand="${k}" class="${netBrand === k ? "on" : ""}" aria-pressed="${netBrand === k}">${l}${d ? ` <b>${d}</b>` : ""}</button>`).join(""); }
  const isRj = netBrand === "rj" && rjOn, nop = $("#netOpen");
  nop.querySelector("span").textContent = isRj ? "เปิด Ruijie" : t("net_open"); nop.title = isRj ? "เปิดเว็บ Ruijie Cloud" : "เปิดเว็บ Omada";
  if (netBrand === "rj") return renderRj();
  if ($("#rjBody")) $("#netBody").innerHTML = "";
  const sites = omSites(), body = $("#netBody"), snap = om.snap || {};
  if (!om.email || (!sites.length && !snap.err)) { body.innerHTML = `<div class="empty-state"><b>${t("net_setup")}</b></div>`; $("#netSites").innerHTML = ""; $("#netSub").textContent = ""; return; }
  if (!sites.length) { body.innerHTML = `<div class="empty-state"><b>${esc(t("om_err", snap.err))}</b></div>`; return; }
  if (!sites.some((s) => s.id === netSite)) netSite = (sites.find((s) => s.devices.some((d) => !d.online)) || sites[0]).id;
  $("#netSites").innerHTML = sites.map((s) => { const dn = s.devices.filter((d) => !d.online).length; return `<button type="button" class="fchip ${s.id === netSite ? "sel" : ""} ${dn ? "bad" : ""}" data-netsite="${esc(s.id)}"><i style="background:${dn ? "var(--bad)" : "#16a34a"}"></i>${esc(s.name)}${dn ? ` <b>${dn}</b>` : ""}</button>`; }).join("");
  const s = sites.find((x) => x.id === netSite), ds = s.devices, on = ds.filter((d) => d.online).length, iss = netIssues(s), hl = netHealth(s, iss), cl = s.clients || [];
  $("#netSub").innerHTML = `<span class="livedot"></span>สด · ทุก 30 วิ · ${snap.at ? ago(new Date(snap.at).toISOString()) : "—"}`;
  const kpi = (icn, lab, val, sub, cls, bar, k) => `<div class="nkpi clk" data-nkpi="${k}"><span class="nki">${ic(icn)}</span><span>${lab}</span><b class="${cls || ""}">${val}</b><small>${sub || ""}</small>${bar != null ? `<div class="kbar"><i style="width:${Math.min(100, bar)}%"></i></div>` : ""}</div>`;
  const cnt = (ty) => { const a = ds.filter((d) => d.type === ty); return `${a.filter((d) => d.online).length}/${a.length}`; };
  const stale = snap.err && snap.errAt > snap.at ? `<div class="mgban netban">${ic("alert")}<span>${esc(t("net_err_old", snap.err))}</span></div>` : "";
  const ports = s.ports || [0, 0], nb = iss.filter((i) => i.lv === "bad").length, nw = iss.filter((i) => i.lv === "warn").length;
  const issHtml = iss.length ? iss.map((i) => `<div class="iss clk" ${i.mac ? `data-ndev="${esc(i.mac)}"` : i.cmac ? `data-ncl="${esc(i.cmac)}"` : i.tab ? `data-ntab="${i.tab}"` : ""}><span class="isi ${i.lv}">${ic(i.lv === "info" ? "help" : "alert")}</span><span><b>${esc(i.t)}</b><small>${esc(i.h)}</small></span>${issTime(i)}<span class="go">${ic("chevr")}</span></div>`).join("") : `<div class="dempty">${ic("check")}<span>ไม่มีอะไรต้องแก้ตอนนี้</span></div>`;
  if (!$("#npan")) {
    body.innerHTML = `<div id="nstale"></div><div id="nstat"></div>
      <div class="nrow2"><section class="pcard nmapc"><div class="pc-h"><h3>ผังเครือข่าย</h3><span class="fine">กดอุปกรณ์เพื่อดูข้อมูล</span><span class="sp" style="flex:1"></span>${mapToolbar("om")}</div><div class="topowrap" id="nmap"></div></section><section class="pcard npan" id="npan"></section></div>
      <section class="pcard ndetail" id="ndetail" hidden></section>
      <section class="pcard dvt" id="omDvt"></section>
      <section class="pcard nuse"><div class="pc-h"><h3>${ic("download")} การใช้อินเทอร์เน็ต</h3><span class="fine" id="nuseSub"></span></div>
        <div class="nusetop"><div class="nkp" id="nkp"></div><div class="nchart" id="nwan"></div></div>
        <div class="nuseth"><h3>${ic("pin")} เครื่องที่ต่ออยู่ <span class="cnt" id="ntN"></span></h3><span class="sp" style="flex:1"></span><span class="cltools" id="omClT"></span><input id="ntq" class="ntq" type="search" placeholder="ค้นหา ชื่อ / IP / MAC / ต่อที่" autocomplete="off" aria-label="ค้นหาเครื่องที่ต่อ"></div>
        <div class="ntbw"><table class="ntbl"><thead><tr><th class="rk">#</th><th>เครื่อง</th><th>IP</th><th><button type="button" data-nsort="loc">ต่ออยู่ที่</button></th><th>สัญญาณ</th><th class="r"><button type="button" data-nsort="use">ใช้เน็ตตอนนี้</button></th><th class="r">ใช้ไปแล้ว</th><th class="r">ออนไลน์มา</th></tr></thead><tbody id="ntb"></tbody></table></div><div class="clpg" id="omPg"></div>
        <div class="nusef fine" id="nusef"></div></section>
      <details class="nmore"><summary>${ic("chevr")} รายละเอียดเพิ่มเติม · เน็ตโรงเรียน, Uptime, ประวัติ, เฟิร์มแวร์</summary><div id="nmorec"></div></details>`;
    $("#ntq").addEventListener("input", (e) => { netTq = e.target.value.trim(); const sc = curSite(); if (sc) { $("#ntb").innerHTML = netTableRows(sc); netPaintPanel(); } });
    body.querySelector(".ntbl thead").addEventListener("click", (e) => { const b = e.target.closest("[data-nsort]"); if (!b) return; netSort = b.dataset.nsort; lsSet("rd.netsort", netSort); const sc = curSite(); if (sc) { $("#ntb").innerHTML = netTableRows(sc); netPaintPanel(); } });
  }
  $("#nstale").innerHTML = stale;
  $("#nstat").innerHTML = netStatusHtml(s);
  dvPaint("om", s);
  const nm = $("#nmap"); if (!$("#omvp")) { nm.innerHTML = `<div class="rtvp omvp" id="omvp" aria-label="ผังเครือข่าย ลากเพื่อเลื่อน เลื่อนล้อเมาส์เพื่อซูม"><div class="rtcv" id="omcv"></div><div id="omOv"></div></div>`; omV.fit = false; }
  $("#omcv").innerHTML = topoSvg(s); { const ds2 = s.devices, prob = (d) => !d.online || (d.upSpeed && d.upSpeed < 1000); $("#omOv").innerHTML = mapOverlay("om", { bad: ds2.filter(prob).length, off: ds2.filter((d) => !d.online).length, gw: ds2.filter((d) => d.type === "gateway").length, sw: ds2.filter((d) => d.type === "switch").length, ap: ds2.filter((d) => d.type === "ap").length }); mapClasses("om"); } pzWire(omV); if (omV.site !== String(s.id) || !omV.fit) { omV.site = String(s.id); omV.fit = true; requestAnimationFrame(() => pzFit(omV)); } else pzApply(omV);
  $("#nkp").innerHTML = netKpiHtml(s); $("#nuseSub").textContent = `${s.name} · อัปเดตทุก 30 วิ`;
  $("#nwan").innerHTML = netWanHtml();
  $("#ntb").innerHTML = netTableRows(s); { const tb = $("#omClT"); if (tb) tb.innerHTML = clTools("Omada", clientGroups(s)); }
  const mo = $("#nmorec"); if (mo) mo.innerHTML = `<div id="netWatch">${watchCard(s)}</div>${uptimeCard(s)}
      <section class="pcard"><div class="ntabs">${[["hist", "clock", "ประวัติ 7 วัน"], ["fw", "download", "เฟิร์มแวร์"], ["aps", "wifi", "Access Point"]].map(([k, i, l]) => `<button type="button" data-ntab="${k}" class="${netTab === k ? "on" : ""}">${ic(i)}${l}</button>`).join("")}</div><div class="ntbody">${netTabBody(s)}</div></section>`;
  netPaintPanel();
  body.classList.add("mot-in"); body.classList.toggle("mot-once", netAnimated); netAnimated = true;
  loadNetTrend().then(() => { const sc = curSite(); if (!sc) return; $("#nwan") && ($("#nwan").innerHTML = netWanHtml()); $("#nkp") && ($("#nkp").innerHTML = netKpiHtml(sc)); $("#nstat") && ($("#nstat").innerHTML = netStatusHtml(sc)); const w = $("#netWatch"); if (w) w.innerHTML = watchCard(sc); if (netSel.startsWith("cl:")) netPaintPanel(); });
}
// ---------- แผงรายละเอียด (ใช้ร่วม: อุปกรณ์ / เครื่องที่ต่อ / พอร์ต / คะแนน) ----------
const curSite = () => omSites().find((x) => x.id === netSite);
const pcOf = (c) => peers.find((p) => (inv[p.ip] && (String(inv[p.ip].host || "").toLowerCase() === String(c.name || "").toLowerCase() || arr(inv[p.ip].mac).some((m) => String(m).replace(/:/g, "-").toUpperCase() === c.mac)))) || peers.find((p) => p.name.toLowerCase() === String(c.name || "").toLowerCase());
function openNetClient(mac) {
  const s = curSite(); if (!s) return; const c = (s.clients || []).find((x) => x.mac === mac); if (!c) return toast("เครื่องนี้ไม่ได้ต่ออยู่ตอนนี้", true);
  netDev = ""; const p = pcOf(c), fs = (omHist.firstSeen || {})[c.mac], dev = s.devices.find((d) => d.name === c.via);
  const kv = (k, v) => (v ? `<span>${k}</span><b data-k="${k}">${v}</b>` : "");
  netDrawer(`<div class="ndh"><span class="apic">${ic(c.wifi ? "wifi" : "lan")}</span><div><b>${esc(c.name)}</b><small>${esc(c.kind || (c.wifi ? "Wi-Fi" : "สาย LAN"))}</small></div><span class="sp"></span><button class="ic" type="button" data-ndclose aria-label="close">${ic("x")}</button></div>
    <div class="ndkv">${kv("IP", esc(c.ip || "—"))}${kv("MAC", `<span class="mono">${esc(c.mac)}</span>`)}${kv("ต่อผ่าน", `${dev ? `<a href="#" data-ndev="${esc(dev.mac)}">${esc(c.via)}</a>` : esc(c.via || "—")}${c.port ? ` · พอร์ต ${c.port}` : ""}${c.ssid ? ` · ${esc(c.ssid)}` : ""}`)}${c.wifi ? kv("สัญญาณ", `${sigBars(c.rssi)} ${c.rssi} dBm · ${c.rssi >= -65 ? "ดี" : c.rssi >= -75 ? "พอใช้" : "อ่อน — อยู่ไกล AP"}`) : ""}${c.wifi && c.ch ? kv("ช่อง / ความเร็ว", `ช่อง ${c.ch}${c.rate ? ` · ${c.rate} Mbps` : ""}`) : ""}${kv("ใช้ข้อมูล", `↓${fmtBytes(c.down)} ↑${fmtBytes(c.up)}`)}${c.dRate || c.uRate ? kv("ความเร็วตอนนี้", `↓ ${fmtRate(c.dRate)} · ↑ ${fmtRate(c.uRate)}`) : ""}${kv("ต่อมาแล้ว", fmtSec(c.uptime))}${kv("เห็นครั้งแรก", fs ? new Date(fs).toLocaleString("th-TH") : "")}</div>
    <label class="fld"><span>ตั้งชื่อเครื่องนี้ (เห็นทุกเครื่องของคุณ)</span><div class="line"><input id="ndAlias" value="${esc(c.name === c.mac ? "" : c.name)}" placeholder="เช่น ปริ้นเตอร์ห้องธุรการ" maxlength="60"><button class="primary sm" type="button" id="ndAliasSave">บันทึก</button></div></label>
    ${p ? `<div class="ndpc"><span>${ic("monitor")} เครื่องนี้อยู่ใน RemoteDesk: <b>${esc(disp(p))}</b></span><button class="primary sm" type="button" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button><button class="ghost sm" type="button" data-ninfo="${esc(p.ip)}">ดูข้อมูลเครื่อง</button></div>` : ""}
    ${netTr && netTr.slots ? `<section class="pcard"><div class="pc-h"><h3>การใช้เน็ตของเครื่องนี้</h3><span class="lgd"><span><i style="background:#3b6cff"></i>ดาวน์โหลด</span><span><i style="background:#0d9488"></i>อัปโหลด</span></span>${rangeSeg()}</div><div class="lcw">${lineChart([{ n: "ดาวน์โหลด", c: "#3b6cff", area: 1, v: netTr.slots.map((x) => (x.cl && x.cl[c.mac] ? (x.cl[c.mac][0] * 8) / 1e6 : x.st === "none" ? null : 0)), fmt: (v) => v.toFixed(2) + " Mbps" }, { n: "อัปโหลด", c: "#0d9488", v: netTr.slots.map((x) => (x.cl && x.cl[c.mac] ? (x.cl[c.mac][1] * 8) / 1e6 : x.st === "none" ? null : 0)), fmt: (v) => v.toFixed(2) + " Mbps" }], { w: 900, h: 190 })}</div></section>` : ""}
    ${(() => { const sib = siblingsOf(s, c); return sib.length > 1 ? `<section class="pcard"><div class="pc-h"><h3>MAC บนพอร์ตเดียวกัน ${sib.length}</h3><span class="fine">${esc(c.via)} พอร์ต ${c.port} · น่าจะเป็นอุปกรณ์ตัวเดียว (เช่น เราเตอร์หลายการ์ด หรือสวิตช์ธรรมดาที่ต่อพ่วง)</span></div><div class="kdl npg-list">${sib.map((x) => `<div class="kdr ${x.mac === c.mac ? "" : "clk"}" ${x.mac === c.mac ? "" : `data-ncl="${esc(x.mac)}"`}><span class="apic">${ic("lan")}</span><span><b class="mono">${esc(x.mac)}</b><small>${esc(x.ip || "ไม่มี IP")}${isMacName(x.name) ? "" : " · " + esc(x.name)} · ↓${fmtBytes(x.down)}</small></span><span class="fine">${x.mac === c.mac ? "กำลังดู" : ""}</span><span class="go">${x.mac === c.mac ? "" : ic("chevr")}</span></div>`).join("")}</div></section>` : ""; })()}`, "cl:" + mac, () => { if (document.activeElement && document.activeElement.id === "ndAlias") return; openNetClient(mac); });
  $("#ndAliasSave").onclick = async () => { try { om = await api("/api/omada", { alias: { mac: c.mac, name: $("#ndAlias").value.trim() } }); toast("บันทึกชื่อแล้ว"); renderNet(); openNetClient(mac); } catch (x) { toast(x.message, true); } };
}
let netPortKeep = false;
function openNetPort(swMac, port) {
  netPortKeep = true;
  netSelPort = netCur.key === "dev:" + swMac && netSelPort === String(port) ? "" : String(port);
  if (netCur.key !== "dev:" + swMac) netDevTab = "ov";
  openNetDev(swMac, netCur.key === "dev:" + swMac);
}
function portInfo(s, d) {
  const p = (d.ports || []).find((x) => String(x.port) === netSelPort); if (!p) return "";
  const c = (s.clients || []).find((x) => !x.wifi && x.via === d.name && String(x.port) === String(p.port)), od = s.devices.find((x) => x.name === p.peer);
  return `<div class="pinfo"><span class="pn ${p.up ? (p.speed >= 1000 ? "g" : "m") : ""}">${p.port}</span><div class="pkv"><div><span>ต่อกับ</span><b>${od ? `<a href="#" data-nsel="dev:${esc(od.mac)}">${esc(od.name)}</a>` : c ? `<a href="#" data-nsel="cl:${esc(c.mac)}">${esc(c.name)}</a>` : p.up ? esc(portPeer(s, d, p) || "ไม่รู้ชื่อ") : "ว่าง"}</b></div><div><span>ความเร็วลิงก์</span><b class="mono">${p.up ? spdTxt(p.speed) : "—"}</b></div><div><span>ส่ง / รับตอนนี้</span><b class="mono">${p.up ? `${fmtRate(p.txRate)} / ${fmtRate(p.rxRate)}` : "—"}</b></div><div><span>ข้อมูลสะสม ส่ง / รับ</span><b class="mono">${p.rx || p.tx ? `${fmtBytes(p.tx)} / ${fmtBytes(p.rx)}` : "—"}</b></div><div><span>จ่ายไฟ PoE</span><b class="mono">${p.poe ? p.poe.toFixed(1) + " W" : "—"}</b></div></div>
    ${p.up && p.speed && p.speed < 1000 ? `<span class="wchip mid">ช้ากว่า 1G · เช็กสาย / หัว RJ45</span>` : ""}</div>
    ${p.name ? `<p class="fine swp-hint">ชื่อพอร์ตใน Omada: <b>${esc(p.name)}</b></p>` : ""}
    ${netTr && netTr.slots ? `<div class="pchart"><div class="pc-h"><h3>ทราฟฟิกพอร์ต ${p.port}</h3><span class="lgd"><span><i style="background:#3b6cff"></i>เข้า Switch</span><span><i style="background:#0d9488"></i>ออกจาก Switch</span></span>${rangeSeg()}</div><div class="lcw">${lineChart([{ n: "เข้า", c: "#3b6cff", area: 1, v: netTr.slots.map((x) => (x.p && x.p[d.mac + "|" + p.port] ? (x.p[d.mac + "|" + p.port][0] * 8) / 1e6 : x.st === "none" ? null : 0)), fmt: (v) => v.toFixed(2) + " Mbps" }, { n: "ออก", c: "#0d9488", v: netTr.slots.map((x) => (x.p && x.p[d.mac + "|" + p.port] ? (x.p[d.mac + "|" + p.port][1] * 8) / 1e6 : x.st === "none" ? null : 0)), fmt: (v) => v.toFixed(2) + " Mbps" }], { w: 900, h: 180 })}</div></div>` : ""}`;
}
function openNetHealth() {
  const s = curSite(); if (!s) return; const iss = netIssues(s), hl = netHealth(s, iss);
  netDrawer(`<div class="ndh"><span class="apic">${ic("shield")}</span><div><b>คะแนนสุขภาพ ${hl.v}/100 · ${hl.lab}</b><small>${esc(s.name)}</small></div><span class="sp"></span><button class="ic" type="button" data-ndclose aria-label="close">${ic("x")}</button></div>
    <p class="fine">เริ่มที่ 100 แล้วหักตามปัญหาที่พบตอนนี้: วิกฤต −25 · เตือน −8 · แจ้งให้ทราบ −2</p>
    <div class="isss bordered">${iss.map((i) => `<div class="iss clk" ${i.mac ? `data-ndev="${esc(i.mac)}"` : i.cmac ? `data-ncl="${esc(i.cmac)}"` : i.tab ? `data-ntab="${i.tab}"` : ""}><span class="isi ${i.lv}">${ic(i.lv === "info" ? "help" : "alert")}</span><span><b>${esc(i.t)}</b><small>${esc(i.h)}</small></span><b class="${i.lv === "bad" ? "bad-t" : i.lv === "warn" ? "warn-t" : "fine"}">−${i.lv === "bad" ? 25 : i.lv === "warn" ? 8 : 2}</b></div>`).join("") || `<div class="dempty">${ic("check")}<span>เต็ม 100 ไม่มีอะไรต้องแก้</span></div>`}</div>`, "health", () => openNetHealth());
}
// ---------- กราฟย้อนหลัง + เฝ้าเน็ตโรงเรียน ----------
let netTr = null, netTrKey = "", netTrAt = 0, netRange = ls("rd.netrange", "24");
async function loadNetTrend(force) {
  const k = netSite + "|" + netRange;
  if (!force && k === netTrKey && Date.now() - netTrAt < 25000) return;
  try { netTr = await api(`/api/nettrend?site=${encodeURIComponent(netSite)}&range=${netRange}`); netTrKey = k; netTrAt = Date.now(); } catch { netTr = null; }
}
const hhmm = (ms) => new Date(ms).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" });
const slotLab = (ms) => (netRange === "7" ? new Date(ms).toLocaleDateString("th-TH", { weekday: "short", day: "numeric" }) + " " : "") + hhmm(ms);
// กราฟเส้น: sets [{n, c, v:[number|null], fmt}] · ช่วงที่ไม่มีข้อมูลเว้นว่าง
function lineChart(sets, o = {}) {
  const W = o.w || 640, H = o.h || 190, L = 46, B = 22, T = o.unit ? 22 : 8, n = sets[0].v.length;
  const all = sets.flatMap((s) => s.v).filter((v) => v != null), mx = o.max || Math.max(1, ...all) * 1.15;
  const X = (i) => L + ((W - L - 8) * i) / Math.max(1, n - 1), Y = (v) => T + (H - T - B) * (1 - v / mx);
  let g = "";
  for (let k = 0; k <= 4; k++) { const v = (mx * k) / 4, y = Y(v); g += `<line x1="${L}" x2="${W - 8}" y1="${y}" y2="${y}" class="lcg"/><text x="${L - 6}" y="${y + 4}" text-anchor="end" class="lct">${o.yfmt ? o.yfmt(v) : mx < 8 ? +v.toFixed(1) : Math.round(v)}</text>`; }
  if (o.unit) g += `<text x="${L - 6}" y="9" text-anchor="end" class="lct lcu">${esc(o.unit)}</text>`;
  const sl = netTr.slots, ticks = 5;
  for (let k = 0; k < ticks; k++) { const i = Math.round(((n - 1) * k) / (ticks - 1)); g += `<text x="${X(i)}" y="${H - 5}" text-anchor="${k === 0 ? "start" : k === ticks - 1 ? "end" : "middle"}" class="lct">${k === ticks - 1 ? "ตอนนี้" : esc(slotLab(sl[i].at))}</text>`; }
  sl.forEach((s, i) => { if (s.st === "down") g += `<rect x="${X(i) - (W - L) / n / 2}" y="${T}" width="${(W - L) / n}" height="${H - T - B}" class="lcdown"/>`; });
  sets.forEach((s) => {
    const d = s.v.map((v, i) => (v == null ? "" : (i && s.v[i - 1] != null ? "L" : "M") + X(i).toFixed(1) + " " + Y(v).toFixed(1))).join("");
    if (s.area) { s.v.forEach((v, i) => {}); const segs = d.split("M").filter(Boolean); segs.forEach((sg) => { const pts = sg.split("L"), x0 = pts[0].split(" ")[0], x1 = pts[pts.length - 1].split(" ")[0]; g += `<path d="M${sg}L${x1} ${Y(0)}L${x0} ${Y(0)}Z" fill="${s.c}" class="lcarea"/>`; }); }
    g += `<path d="${d}" fill="none" stroke="${s.c}" stroke-width="2" stroke-linejoin="round" class="lcline"/>`;
  });
  if (all.length < 3) return `<div class="lcempty" style="height:${Math.round(H * 0.7)}px"><span>กำลังเก็บข้อมูล · กราฟจะขึ้นเมื่อมีข้อมูลพอ (ประมาณ 1–2 ชม. ที่แอปเปิดอยู่)</span><i></i></div>`;
  const id = "lc" + Math.random().toString(36).slice(2, 8);
  window.__lc = window.__lc || {}; window.__lc[id] = { sets, X, Y, n, L, W, H, T, B, o };
  return `<svg class="lc" viewBox="0 0 ${W} ${H}" data-lc="${id}">${g}<line class="lcx" y1="${T}" y2="${H - B}" style="display:none"/><g class="lcm"></g><rect x="${L}" y="0" width="${W - L}" height="${H}" fill="transparent" class="lchit"/></svg>`;
}
// วาดกราฟใหม่ให้กว้างเท่าที่วางจริง (ไม่ให้ตัวหนังสือในกราฟถูกขยายตามความกว้าง)
let lcFixQ = 0;
function lcFix() { lcFixQ = 0; $$("svg.lc").forEach((svg) => { const c = (window.__lc || {})[svg.dataset.lc], w = Math.round(svg.getBoundingClientRect().width); if (!c || !w || w < 200 || Math.abs(w - c.W) < 24) return; const tmp = document.createElement("div"); tmp.innerHTML = lineChart(c.sets, { ...c.o, w }); const nv = tmp.firstElementChild; if (nv) { delete window.__lc[svg.dataset.lc]; svg.replaceWith(nv); } }); }
const lcFixSoon = () => { if (!lcFixQ) lcFixQ = requestAnimationFrame(lcFix); };
new MutationObserver((ms) => { if (ms.some((m) => [...m.addedNodes].some((n) => n.nodeType === 1 && (n.matches("svg.lc") || n.querySelector("svg.lc"))))) lcFixSoon(); }).observe(document.body, { childList: true, subtree: true });
addEventListener("resize", lcFixSoon);
function lcHover(e) {
  const svg = e.target.closest("svg.lc"), tip = $("#lcTip"); if (!svg) { if (tip) tip.hidden = true; $$("svg.lc .lcx").forEach((x) => (x.style.display = "none")); $$("svg.lc .lcm").forEach((x) => (x.innerHTML = "")); return; }
  const c = window.__lc[svg.dataset.lc]; if (!c) return;
  const r = svg.getBoundingClientRect(), x = ((e.clientX - r.left) / r.width) * c.W, i = Math.max(0, Math.min(c.n - 1, Math.round(((x - c.L) / (c.W - c.L - 8)) * (c.n - 1))));
  const lx = svg.querySelector(".lcx"); lx.style.display = ""; lx.setAttribute("x1", c.X(i)); lx.setAttribute("x2", c.X(i));
  svg.querySelector(".lcm").innerHTML = c.sets.filter((s) => s.v[i] != null).map((s) => `<circle cx="${c.X(i)}" cy="${c.Y(s.v[i])}" r="4" fill="${s.c}" stroke="#fff" stroke-width="2"/>`).join("");
  const sl = netTr.slots[i], st = sl.st === "down" ? "<b>เน็ต/ไฟที่โรงเรียนหลุด</b>" : sl.st === "none" ? "<span>ไม่มีข้อมูลช่วงนี้</span>" : c.sets.map((s) => `${esc(s.n)} <b>${s.v[i] == null ? "—" : s.fmt(s.v[i])}</b>`).join("<br>");
  tip.innerHTML = `${esc(slotLab(sl.at))}<br>${st}`; tip.hidden = false; tip.style.left = Math.min(e.clientX + 14, innerWidth - 220) + "px"; tip.style.top = e.clientY - 12 + "px";
}
document.addEventListener("mousemove", (e) => { if (e.target.closest && (e.target.closest("svg.lc") || !$("#lcTip").hidden)) lcHover(e); });
function rangeSeg() { return `<div class="seg nrng">${[["24", "24 ชม."], ["7", "7 วัน"]].map(([k, l]) => `<button type="button" data-nrange="${k}" class="${netRange === k ? "on" : ""}">${l}</button>`).join("")}</div>`; }
function trendCards(s) {
  if (!netTr || !netTr.slots) return "";
  const sl = netTr.slots, mb = (v) => (v * 8) / 1e6;
  const wan = lineChart([{ n: "ดาวน์โหลด", c: "#3b6cff", area: 1, v: sl.map((x) => (x.d == null ? null : mb(x.d))), fmt: (v) => v.toFixed(1) + " Mbps" }, { n: "อัปโหลด", c: "#0d9488", v: sl.map((x) => (x.u == null ? null : mb(x.u))), fmt: (v) => v.toFixed(1) + " Mbps" }]);
  const cli = lineChart([{ n: "เครื่องที่ต่อ", c: "#3b6cff", area: 1, v: sl.map((x) => (x.c == null ? null : x.c)), fmt: (v) => Math.round(v) + " เครื่อง" }]);
  const sp = s.devices.map((d) => {
    const v = sl.map((x) => (x.dev && x.dev[d.mac] != null ? (x.dev[d.mac] * 8) / 1e6 : null)), vv = v.filter((x) => x != null), m = Math.max(0.001, ...vv), last = v[v.length - 1];
    const path = v.map((x, i) => (x == null ? "" : (i && v[i - 1] != null ? "L" : "M") + ((i * 200) / (v.length - 1)).toFixed(1) + " " + (32 - (x / m) * 28).toFixed(1))).join("");
    return `<div class="nspk clk" data-ndev="${esc(d.mac)}"><b>${esc(d.name)}</b><small>${vv.length >= 3 ? `สูงสุด ${m.toFixed(1)} Mbps · ${d.online ? `ตอนนี้ ${last == null ? "—" : last.toFixed(1) + " Mbps"}` : "หลุดอยู่"}` : "ยังไม่มีข้อมูล"}</small>${vv.length < 3 ? `<div class="spkwait">กำลังเก็บข้อมูล<i></i></div>` : `<svg viewBox="0 0 200 34" preserveAspectRatio="none"><path d="${path}" fill="none" stroke="${d.online ? "#3b6cff" : "#c62828"}" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`}</div>`;
  }).join("");
  return `<div class="ng3 ng2e"><section class="pcard"><div class="pc-h"><h3>${ic("download")} ความเร็วอินเทอร์เน็ต</h3><span class="lgd"><span><i style="background:#3b6cff"></i>ดาวน์โหลด</span><span><i style="background:#0d9488"></i>อัปโหลด</span></span>${rangeSeg()}</div><div class="lcw">${wan}</div></section>
    <section class="pcard"><div class="pc-h"><h3>${ic("user")} จำนวนเครื่องที่ต่อ</h3><span class="fine">สาย + Wi-Fi</span>${rangeSeg()}</div><div class="lcw">${cli}</div></section></div>
    <section class="pcard"><div class="pc-h"><h3>${ic("pulse")} ทราฟฟิกต่ออุปกรณ์</h3><span class="fine">${netRange === "7" ? "7 วัน" : "24 ชม."} · คลิกเพื่อเปิดรายละเอียด</span></div><div class="nspks">${sp}</div></section>`;
}
function watchCard(s) {
  if (!netTr || !netTr.slots) return "";
  const sl = netTr.slots, now = om.snap && om.snap.sites ? s : s, down = siteAllOffJs(s), last = sl.filter((x) => x.ping != null).slice(-1)[0];
  const pcs = (s.clients || []).filter((c) => pcOf(c)).length, mins = Math.round((netTr.todaySec || 0) / 60);
  const ev = (netTr.events || []).slice(0, 6).map((e) => `<div class="ev"><span class="fine">${new Date(e.at).toLocaleDateString() === new Date().toLocaleDateString() ? hhmm(e.at) : new Date(e.at).toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hhmm(e.at)}</span><span class="d" style="background:${e.kind === "netdown" ? "var(--bad)" : "var(--ok)"}"></span><span>${e.kind === "netdown" ? "<b>เน็ต/ไฟที่โรงเรียนหลุด</b> · อุปกรณ์ Omada หลุดพร้อมกันทั้งหมด" : `<b>กลับมาแล้ว</b> · หลุดไป ${Math.max(1, Math.round((+e.note || 0) / 60))} นาที`}</span></div>`).join("");
  return `<section class="pcard nwatch"><div class="pc-h"><h3>${ic("wifi")} อินเทอร์เน็ตโรงเรียน</h3><span class="wchip ${down ? "bad" : "ok"}">${down ? "● หลุดอยู่" : "● ใช้งานได้"}</span><span class="sp"></span>${rangeSeg()}</div>
    <div class="npk"><div><span>Ping ไปเครื่องที่โรงเรียน</span><b>${last ? Math.round(last.ping) + " ms" : "—"}</b><small>${pcs ? `ผ่าน Tailscale · ${pcs} เครื่องอยู่ในวง` : "ยังไม่เจอเครื่อง RemoteDesk ที่ต่อวงนี้"}</small></div>
      <div><span>หลุดวันนี้</span><b class="${netTr.todayN ? "bad-t" : ""}">${netTr.todayN || 0} ครั้ง</b><small>${mins ? `รวม ${mins} นาที` : "ไม่มี"}</small></div>
      <div><span>Uptime ${netRange === "7" ? "7 วัน" : "24 ชม."}</span><b>${netTr.uptime == null ? "—" : netTr.uptime.toFixed(1) + "%"}</b><small>นับเฉพาะช่วงที่มีข้อมูล</small></div>
      <div><span>ช่วงที่หลุดบ่อย</span><b class="sm">${netTr.peakHour >= 0 ? `${String(netTr.peakHour).padStart(2, "0")}:00–${String((netTr.peakHour + 1) % 24).padStart(2, "0")}:00` : "—"}</b><small>${netTr.peakHour >= 0 ? `${netTr.peakN} จาก ${netTr.totN} ครั้งใน 30 วัน` : "ยังไม่เคยหลุด"}</small></div></div>
    <div class="nstrip">${sl.map((x) => `<i class="${x.st}" title="${esc(slotLab(x.at))} · ${({ ok: "ปกติ", slow: "ช้า", down: "หลุด", none: "ไม่มีข้อมูล" })[x.st]}${x.ping != null ? ` · ${Math.round(x.ping)} ms` : ""}"></i>`).join("")}</div>
    <div class="lgd nstripl"><span><i class="ok"></i>ปกติ</span><span><i class="slow"></i>ช้า (&gt;150 ms)</span><span><i class="down"></i>หลุด</span><span><i class="none"></i>ไม่มีข้อมูล (ไม่มีคอมแอดมินเปิดอยู่)</span></div>
    <div class="lcw">${lineChart([{ n: "Ping", c: "#3b6cff", v: sl.map((x) => (x.ping == null ? null : x.ping)), fmt: (v) => Math.round(v) + " ms" }], { w: 1280, h: 140, yfmt: (v) => Math.round(v) })}</div>
    ${ev ? `<div class="tl nwev">${ev}</div>` : ""}</section>`;
}
const siteAllOffJs = (s) => s.devices.length >= 2 && s.devices.every((d) => !d.online);
// ---------- การ์ดตัวเลข → แผงแยกย่อย ----------
function openKpi(k) {
  const s = curSite(); if (!s) return; netDev = "";
  const row = (attr, icn, a, b, w) => `<div class="kdr clk" ${attr}><span class="apic">${ic(icn)}</span><span><b>${esc(a)}</b><small>${b}</small></span>${w != null ? `<span class="kbar"><i style="width:${Math.max(2, Math.min(100, w))}%"></i></span>` : ""}<span class="go">${ic("chevr")}</span></div>`;
  const cl = s.clients || [], titles = { dev: ["wifi", "อุปกรณ์ทั้งหมด"], cli: ["user", "เครื่องที่ต่ออยู่"], wan: ["download", "ใครใช้เน็ตตอนนี้"], port: ["lan", "พอร์ตแยกตาม Switch"], poe: ["bolt", "พอร์ตที่จ่ายไฟ PoE"], wifi: ["pulse", "Wi-Fi แยกตาม AP"] };
  let body = "";
  if (k === "dev") body = s.devices.slice().sort((a, b) => a.online - b.online).map((d) => row(`data-ndev="${esc(d.mac)}"`, d.type === "ap" ? "wifi" : "lan", d.name, `${d.online ? `<span class="ok-t">ออนไลน์</span> · ${esc(d.uptime || "")}` : `<span class="bad-t">หลุด</span>${d.lastSeen ? " ตั้งแต่ " + hhmm(d.lastSeen) : ""}`} · ${esc(d.ip)} · ${d.clients || 0} เครื่อง`)).join("");
  if (k === "cli") body = cl.slice().sort((a, b) => a.wifi - b.wifi || String(a.name).localeCompare(b.name)).map((c) => row(`data-ncl="${esc(c.mac)}"`, c.wifi ? "wifi" : "lan", c.name, `${esc(c.ip || c.mac)} · ${c.wifi ? `${esc(c.via)} · ${c.rssi} dBm` : `${esc(c.via)} พอร์ต ${c.port || "?"}`}${pcOf(c) ? " · <b>มีใน RemoteDesk</b>" : ""}`)).join("");
  if (k === "wan") { const a = cl.slice().sort((p, q) => (q.dRate || 0) + (q.uRate || 0) - ((p.dRate || 0) + (p.uRate || 0))), mx = Math.max(1, ...a.map((c) => (c.dRate || 0) + (c.uRate || 0))); const live = a.some((c) => c.dRate || c.uRate), tb = cl.slice().sort((p, q) => q.down + q.up - (p.down + p.up)), tm = Math.max(1, ...tb.map((c) => c.down + c.up));
    body = live ? `<p class="fine">อัตราตอนนี้ คำนวณจากรอบดึงข้อมูลล่าสุด (ทุก 30 วิ)</p>` + a.slice(0, 15).map((c) => row(`data-ncl="${esc(c.mac)}"`, c.wifi ? "wifi" : "lan", c.name, `↓ ${fmtRate(c.dRate)} · ↑ ${fmtRate(c.uRate)}`, (((c.dRate || 0) + (c.uRate || 0)) / mx) * 100)).join("")
      : `<p class="fine">ยังคำนวณความเร็วตอนนี้ไม่ได้ (ต้องรอดึงข้อมูลอีกรอบ ~30 วิ) · แสดงยอดใช้ตั้งแต่ต่อรอบนี้แทน</p>` + tb.slice(0, 15).map((c) => row(`data-ncl="${esc(c.mac)}"`, c.wifi ? "wifi" : "lan", c.name, `↓ ${fmtBytes(c.down)} · ↑ ${fmtBytes(c.up)}`, ((c.down + c.up) / tm) * 100)).join("") + `<button class="ghost sm" type="button" data-nclose-go="trend">ดูกราฟย้อนหลัง ›</button>`; }
  if (k === "port") body = s.devices.filter((d) => d.type === "switch").map((d) => { const ps = d.ports || [], up = ps.filter((p) => p.up), slow = up.filter((p) => p.speed && p.speed < 1000).length; return `<h4>${esc(d.name)} <span class="fine">ใช้ ${up.length}/${ps.length}${slow ? ` · ช้ากว่า 1G ${slow} พอร์ต` : ""}</span></h4>${portGrid(d)}`; }).join("") + `<p class="fine">คลิกพอร์ตเพื่อดูรายละเอียด</p>`;
  if (k === "poe") { const a = []; s.devices.forEach((d) => (d.ports || []).filter((p) => p.poe).forEach((p) => a.push({ d, p }))); a.sort((x, y) => y.p.poe - x.p.poe); const mx = Math.max(1, ...a.map((x) => x.p.poe)); body = a.map(({ d, p }) => row(`data-nport="${esc(d.mac)}|${p.port}"`, "bolt", `${d.name} · พอร์ต ${p.port}`, `${esc(p.peer || "ไม่ทราบอุปกรณ์")} · ${p.poe.toFixed(1)} W`, (p.poe / mx) * 100)).join("") || `<p class="fine">ไม่มีพอร์ตที่จ่ายไฟ</p>`; }
  if (k === "wifi") body = s.devices.filter((d) => d.type === "ap").map((d) => { const n = cl.filter((c) => c.wifi && c.via === d.name).length; return row(`data-ndev="${esc(d.mac)}"`, "wifi", d.name, `${d.online ? "" : '<span class="bad-t">หลุด</span> · '}${(d.radios || []).map((r) => `${esc(r.band)} ช่อง ${r.ch}${r.on ? "" : " (ปิด)"}`).join(" · ") || "—"} · ${n} เครื่อง`, d.online ? (n / Math.max(1, ...s.devices.filter((x) => x.type === "ap").map((x) => cl.filter((c) => c.wifi && c.via === x.name).length))) * 100 : 0); }).join("") + `<p class="fine">ใช้ช่องสัญญาณรวม ${s.chUtil || 0}% ${s.chUtil >= 60 ? "· หนาแน่น ลองเปลี่ยนช่องในเว็บ Omada" : "· ปกติ"}</p>`;
  const [ti, tt] = titles[k];
  netDrawer(`<div class="ndh"><span class="apic">${ic(ti)}</span><div><b>${tt}</b><small>${esc(s.name)}</small></div><span class="sp"></span><button class="ic" type="button" data-ndclose aria-label="close">${ic("x")}</button></div><div class="kdl">${body}</div>`, "kpi:" + k, () => openKpi(k));
}
// ================= v8: แบบเว็บ Omada · หน้าเดียวจบ =================
let netSel = "", netTq = "";

// กราฟเล็ก + แถบสถานะ 24 ชม. (ใช้ในการ์ดตัวเลขทั้งสองค่าย)
function sparkSvg(vals) { const v = (vals || []).filter((x) => x != null); if (v.length < 3) return ""; const mx = Math.max(1, ...v), mn = Math.min(...v), W = 100, H = 24, pts = v.map((x, i) => `${((i / (v.length - 1)) * W).toFixed(1)},${(H - 2 - ((x - mn) / Math.max(1e-9, mx - mn)) * (H - 4)).toFixed(1)}`).join(" "); return `<svg class="nspark" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="var(--acc)" stroke-width="1.6" vector-effect="non-scaling-stroke"/></svg>`; }
function stripHtml(sts) { if (!sts || !sts.length) return ""; const n = 24, step = sts.length / n, out = []; for (let i = 0; i < n; i++) { const seg = sts.slice(Math.floor(i * step), Math.max(Math.floor(i * step) + 1, Math.floor((i + 1) * step))); out.push(seg.includes("down") ? "o" : seg.includes("slow") ? "s" : seg.every((x) => x === "none") ? "n" : ""); } return `<span class="nstrip2" aria-hidden="true">${out.map((c) => `<i class="${c}"></i>`).join("")}</span>`; }
function netStatusHtml(s) {
  const iss = netIssues(s), ds = s.devices, on = ds.filter((d) => d.online).length, cg = clientGroups(s), bad = iss.filter((i) => i.lv === "bad"), warn = iss.filter((i) => i.lv === "warn");
  const down = siteAllOffJs(s), hl = netHealth(s, iss), n = bad.length + warn.length;
  const main = down ? { t: "เน็ตหรือไฟที่โรงเรียนน่าจะล่ม" } : bad[0] || warn[0];
  const lv = down || bad.length ? "bad" : warn.length ? "warn" : "ok";
  const cnt = (ty) => { const a2 = ds.filter((d) => d.type === ty); return a2.length ? `${ty === "ap" ? "AP" : "Switch"} ${a2.filter((d) => d.online).length}/${a2.length}` : ""; };
  const wifi = cg.filter((c) => c.wifi).length, w = s.wan || [], up = netTr && netTr.uptime != null ? netTr.uptime : null, todayN = netTr ? netTr.todayN || 0 : 0;
  const r = 27, c = 2 * Math.PI * r, col = lv === "bad" ? "var(--bad)" : lv === "warn" ? "var(--warn)" : "var(--ok)";
  const k = (attr, hot, icn, icls, lab, num, desc) => `<button type="button" class="nk ${hot}" ${attr}><span class="top"><span class="nib ${icls}">${ic(icn)}</span>${lab}</span><b class="n">${num}</b><span class="d">${desc}</span></button>`;
  return `<div class="nkpis">
    <button type="button" class="nk nkh" data-nptab="iss"><span class="ring"><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${r}" fill="none" stroke="var(--s3)" stroke-width="7"/><circle cx="32" cy="32" r="${r}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(hl.v / 100) * c} ${c}" transform="rotate(-90 32 32)"/></svg><b>${hl.v}</b></span>
      <span class="t"><span>คะแนนเครือข่าย</span><b class="${lv === "ok" ? "ok-t" : lv === "bad" ? "bad-t" : "warn-t"}">${lv === "ok" ? "ทุกอย่างปกติ" : `ต้องแก้ ${down ? "ด่วน" : n + " อย่าง"}`}</b><small>${esc(lv === "ok" ? `อุปกรณ์ออนไลน์ครบ ${on} ตัว` : main.t)}</small></span></button>
    ${k('data-dvjump="omDvt"', on < ds.length ? "hot" : "", "lan", on < ds.length ? "bad" : "ok", "อุปกรณ์ออนไลน์", `<span class="${on < ds.length ? "bad-t" : ""}">${on}</span><small>/${ds.length}</small>`, [cnt("switch"), cnt("ap")].filter(Boolean).join(" · ") || "—")}
    ${k('data-njump="clients"', "", "user", "acc", "เครื่องที่ต่อ", cg.length, `สาย ${cg.length - wifi} · Wi-Fi ${wifi}${sparkSvg(netTr && netTr.slots ? netTr.slots.map((x) => x.c) : [])}`)}
    ${k('data-njump="usage"', "", "download", "acc", "เน็ตตอนนี้", w[0] || w[1] ? fmtRate(w[0]).replace(/ (\w+)$/, "<small>$1</small>") : "—", `${w[0] || w[1] ? `อัปโหลด ${fmtRate(w[1])}` : "ยังไม่มีข้อมูล"}${sparkSvg(netTr && netTr.slots ? netTr.slots.map((x) => x.d) : [])}`)}
    ${k('data-njump="usage"', todayN ? "hot" : up != null && up < 99 ? "hotw" : "", "pulse", todayN ? "bad" : up != null && up < 99 ? "warn" : "ok", `เน็ตปกติ ${netRange === "7" ? "7 วัน" : "24 ชม."}`, up == null ? "—" : `<span class="${up < 99 ? "warn-t" : "ok-t"}">${up >= 99.95 ? "100" : up.toFixed(1)}</span><small>%</small>`, `หลุดวันนี้ ${todayN} ครั้ง${stripHtml(netTr && netTr.slots ? netTr.slots.map((x) => x.st || "ok") : [])}`)}
  </div>`;
}
let netPTab = "iss";


function mapScroll(sel) { const vp = $(sel), sc = $("#vNet"); if (!vp || !sc) return; const d = vp.getBoundingClientRect().top - 140; if (Math.abs(d) > 60) sc.scrollTop += d; }
// แถบออนไลน์ 24 ชม. จากเหตุการณ์หลุด/กลับมา
function onlineStrip(evs, nowOn) { const now = Date.now(), H = 3600000, e = (evs || []).filter((x) => x.kind === "down" || x.kind === "up").sort((a, b) => b.at - a.at); let on = nowOn, k = 0; const cells = [];
  let unk = false; for (let i = 0; i < 24; i++) { const t1 = now - i * H, t0 = t1 - H; if (unk) { cells.unshift("n"); continue; } let off = !on; while (k < e.length && e[k].at > t0) { if (e[k].at <= t1) off = true; on = e[k].kind === "down"; k++; } if (k >= e.length && e.length && e[e.length - 1].kind === "up" && !on) unk = true; cells.unshift(off ? "o" : ""); }
  return `<div class="ostrip">${stripHtml(cells.map((c) => (c === "n" ? "none" : c ? "down" : "ok")))}<div class="fine ostl"><span>24 ชม.ก่อน</span><span>12 ชม.</span><span>ตอนนี้</span></div></div>`; }
function detTabs(cur, portLab) { const t = (k, l) => `<button type="button" data-dtab="${k}" class="${cur === k ? "on" : ""}" aria-pressed="${cur === k}">${l}</button>`; return `<div class="dtabs2" role="group" aria-label="มุมมองรายละเอียด">${t("ov", "ภาพรวม")}${t("ports", portLab)}${t("cl", "เครื่องที่ต่อ / เหตุการณ์")}</div>`; }
let detTab = "ov";
document.addEventListener("click", (e) => { const b = e.target.closest("[data-dtab]"); if (b) { detTab = b.dataset.dtab; const p = b.closest(".ndetail"); if (p) { p.querySelectorAll("[data-dtab]").forEach((x) => { x.classList.toggle("on", x === b); x.setAttribute("aria-pressed", x === b); }); const g = p.querySelector(".dgrid"); if (g) g.dataset.dtab = detTab; } return; }
  const c = e.target.closest("[data-copy]"); if (c) { e.stopPropagation(); navigator.clipboard && navigator.clipboard.writeText(c.dataset.copy).then(() => toast("คัดลอก " + c.dataset.copy), () => toast("คัดลอกไม่ได้", true)); } }, true);
const cpy = (v) => (v ? `<button type="button" class="cpy mono" data-copy="${esc(v)}" title="คัดลอก">${esc(v)}${ic("copy")}</button>` : "");
// แถวเหตุการณ์ (ใช้ร่วมสองค่าย)
const EVK = { down: ["หลุด", "bad", "alert"], up: ["กลับมาออนไลน์", "ok", "check"], slow: ["ลิงก์ช้าลง", "warn", "alert"], fast: ["ลิงก์เร็วขึ้น", "ok", "check"], new: ["เครื่องใหม่เข้าวง", "acc", "help"] };
function evRow(at, kind, dev, note, attr) { const k = EVK[kind] || [kind, "acc", "help"]; return `<div class="it7 ${attr ? "clk" : ""}" ${attr || ""}><span class="nib ${k[1]}">${ic(k[2])}</span><span><b>${esc(dev || "")} ${k[0]}</b>${note ? `<small>${esc(note)}</small>` : ""}</span><span class="tm">${hhmm(at)}<small>${esc(new Date(at).toLocaleDateString("th-TH", { day: "numeric", month: "short" }))}</small></span></div>`; }
function panIss(s) {
  const iss = netIssues(s), cg = clientGroups(s), sev = { bad: ["bad", "alert"], warn: ["warn", "alert"], info: ["acc", "help"] };
  const issH = iss.map((i) => { const one = i.mac ? `data-ndev="${esc(i.mac)}"` : i.cmac ? `data-ncl="${esc(i.cmac)}"` : "";
      return `<div class="it7 ${one ? "clk" : ""}" ${one}><span class="nib ${sev[i.lv][0]}">${ic(sev[i.lv][1])}</span><span><b>${esc(i.t)}</b><small>${esc(i.h)}</small>${i.mac ? `<span class="itc"><button type="button" data-mapgo="om:${esc(i.mac)}">ดูในผัง ›</button></span>` : ""}${!one && i.items && i.items.length ? `<span class="itc">${i.items.map((x) => `<button type="button" data-ncl="${esc(x.mac)}">${esc(x.name)} ›</button>`).join("")}</span>` : ""}</span><span class="tm">${i.at ? hhmm(i.at) + `<small>${esc(ago(new Date(i.at).toISOString()))}</small>` : ""}</span></div>`; }).join("") || `<div class="dempty">${ic("check")}<span>ไม่มีอะไรต้องแก้ตอนนี้</span></div>`;
  const devH = s.devices.slice().sort((a2, b) => a2.online - b.online).map((d) => { const k = cg.filter((c) => c.via === d.name).length, pu = (d.ports || []).filter((p) => p.up).length, pt = (d.ports || []).length;
      return `<div class="pcl clk" data-ndev="${esc(d.mac)}"><span class="pp ${d.online ? "" : "bad"}">${d.type === "ap" ? "AP" : "SW"}</span><span><b>${esc(d.name)}</b><small class="${d.online ? "" : "bad-t"}">${esc(d.ip)} · ${d.online ? `${k} เครื่อง` : "หลุดอยู่"}</small></span><span class="pr">${d.online ? (d.type === "switch" && pt ? `${pu}/${pt} พอร์ต<span class="pbar"><i style="width:${(pu / pt) * 100}%"></i></span>` : (d.radios || []).length ? "ช่อง " + d.radios.map((r) => r.ch).join("/") : "") : "—"}</span></div>`; }).join("");
  const evs = (omHist.events || []).filter((e) => e.site === s.name).sort((a, b) => b.at - a.at).slice(0, 80), byName = Object.fromEntries(s.devices.map((d) => [d.name, d.mac]));
  const evH = evs.map((e) => evRow(e.at, e.kind, e.dev, e.kind === "up" && e.note ? `หลุดไป ${Math.max(1, Math.round(+e.note / 60))} นาที` : e.note && e.kind !== "up" ? e.note : "", byName[e.dev] ? `data-ndev="${esc(byName[e.dev])}"` : "")).join("") || `<div class="dempty">${ic("check")}<span>ยังไม่มีเหตุการณ์ (เก็บตั้งแต่ติดตั้งแอป)</span></div>`;
  return `<div class="nptabs" role="group" aria-label="มุมมองแผงขวา"><button type="button" data-nptab="iss" class="${netPTab === "iss" ? "on" : ""}">ต้องดูแล <b class="${iss.length ? "bad" : ""}">${iss.length}</b></button><button type="button" data-nptab="top" class="${netPTab === "top" ? "on" : ""}">ใช้เน็ตมากสุด</button><button type="button" data-nptab="ev" class="${netPTab === "ev" ? "on" : ""}">เหตุการณ์ <b>${evs.length}</b></button><span class="sp"></span></div><div class="npb">${netPTab === "top" ? topUseHtml(cg.map((c) => ({ name: c.name || c.mac, ip: c.ip, via: c.via, rate: (c.dRate || 0) + (c.uRate || 0), d: c.dRate || 0, u: c.uRate || 0, tot: (c.down || 0) + (c.up || 0), attr: `data-ncl="${esc(c.mac)}"` })), (n) => { const d = s.devices.find((x) => x.name === n); return d ? `data-ndev="${esc(d.mac)}"` : ""; }) : netPTab === "ev" ? evH : issH}</div>`;
}
let netShowEmpty = false;
function portPeer(s, d, p) { const g = clientGroups(s).find((c) => !c.wifi && c.via === d.name && String(c.port) === String(p.port)); return g && (!p.peer || isMacName(p.peer) || g.group) ? g.name : p.peer || ""; }
function detDev(s, d) {
  const cg = clientGroups(s), kids = cg.filter((c) => c.via === d.name), up = (() => { let a = 0, b = 0; Object.entries(omHist.days || {}).forEach(([k, v]) => { if (k.endsWith("|" + d.mac)) { a += v[0]; b += v[1]; } }); return b ? ((a / b) * 100).toFixed(1) + "%" : "—"; })();
  const par = s.devices.find((x) => (x.ports || []).some((q) => q.peer === d.name && String(q.port) === String(d.upPort)));
  const evs = (omHist.events || []).filter((e) => e.dev === d.name).sort((a, b) => b.at - a.at).slice(0, 6);
  const st = !d.online ? `<span class="wchip bad">หลุด${d.lastSeen ? " ตั้งแต่ " + hhmm(d.lastSeen) : ""}</span>` : d.upSpeed && d.upSpeed < 1000 ? `<span class="wchip mid">ต่อแค่ ${d.upSpeed} Mbps</span>` : `<span class="wchip ok">ปกติ</span>`;
  const kv = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const v = netTr && netTr.slots ? netTr.slots.map((x) => (x.dev && x.dev[d.mac] != null ? (x.dev[d.mac] * 8) / 1e6 : null)) : null;
  const wifi = kids.filter((c) => c.wifi), band = (c) => (c.ch > 14 ? "5G" : "2.4G"), ps = d.ports || [];
  const hw = d.type === "switch" && ps.length ? `<h4>พอร์ต <span class="fine">ใช้ ${ps.filter((p) => p.up).length}/${ps.length} · PoE ${(d.poeW || 0).toFixed(1)} W · กดพอร์ตหรือแถวเพื่อดูรายละเอียด</span></h4>${swPanel(d)}${portInfo(s, d)}
      <div class="dtbl"><table class="ptbl"><thead><tr><th>#</th><th>ต่อกับ</th><th>ชื่อพอร์ตใน Omada</th><th>ลิงก์</th><th>PoE</th><th>ส่ง / รับตอนนี้</th></tr></thead><tbody>${ps.filter((p) => p.up || netShowEmpty || String(p.port) === netSelPort).map((p) => `<tr class="clk ${String(p.port) === netSelPort ? "sel" : ""} ${p.up ? "" : "off"}" data-nport="${esc(d.mac)}|${p.port}"><td class="mono">${p.port}</td><td><b>${portPeer(s, d, p) ? esc(portPeer(s, d, p)) : p.up ? "มีอุปกรณ์ (ไม่รู้ชื่อ)" : "ว่าง"}</b></td><td class="fine">${esc(p.name || "")}</td><td class="mono ${p.up && p.speed < 1000 ? "warn-t" : ""}">${p.up ? spdTxt(p.speed) : "—"}</td><td class="mono">${p.poe ? p.poe.toFixed(1) + " W" : ""}</td><td class="mono">${p.up ? `${fmtRate(p.txRate)} / ${fmtRate(p.rxRate)}` : ""}</td></tr>`).join("")}</tbody></table></div>${ps.some((p) => !p.up) ? `<button type="button" class="linkbtn" data-nempty>${netShowEmpty ? "ซ่อนพอร์ตว่าง" : `แสดงพอร์ตว่างด้วย (${ps.filter((p) => !p.up).length})`}</button>` : ""}`
    : d.type === "ap" ? `<h4>วิทยุ Wi-Fi <span class="fine">ใช้ช่องสัญญาณรวมทั้งไซต์ ${s.chUtil || 0}%</span></h4><div class="dtbl"><table class="ptbl"><thead><tr><th>ย่าน</th><th>ช่อง</th><th>ความกว้าง</th><th>กำลังส่ง</th><th>เครื่องที่ต่อ</th></tr></thead><tbody>${(d.radios || []).map((r) => `<tr class="${r.on ? "" : "off"}"><td><b>${esc(r.band)}</b>${r.on ? "" : ' <small class="fine">ปิดอยู่</small>'}</td><td class="mono">${r.ch || "—"}</td><td class="mono">${esc(r.width || "—")}</td><td class="mono">${r.power ? r.power + " dBm" : "—"}</td><td class="mono">${wifi.filter((c) => band(c) === (String(r.band).startsWith("5") ? "5G" : "2.4G")).length}</td></tr>`).join("") || `<tr><td colspan="5" class="fine">${d.online ? "ไม่มีข้อมูลวิทยุ" : "อุปกรณ์หลุดอยู่"}</td></tr>`}</tbody></table></div>${wifi.length ? `<p class="fine">สัญญาณเฉลี่ย ${Math.round(wifi.reduce((a, c) => a + (c.rssi || 0), 0) / wifi.length)} dBm · อ่อน (ต่ำกว่า -75) ${wifi.filter((c) => c.rssi && c.rssi < -75).length} เครื่อง</p>` : ""}` : "";
  return `<div class="dhd"><span class="pic">${ic(d.type === "ap" ? "wifi" : "lan")}</span><div><b>${esc(d.name)}</b><small>${esc(d.model)} · ${cpy(d.ip)} ${cpy(d.mac)}</small></div>${st}<span class="sp"></span><button type="button" class="ghost sm" data-nomada>${ic("ext")}เปิดใน Omada</button><button type="button" class="nx" data-nx aria-label="ปิด">${ic("x")}</button></div>${detTabs(detTab, d.type === "ap" ? "วิทยุ Wi-Fi" : "พอร์ต")}
    ${!d.online ? `<div class="pwarn">หลุดมา${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""} · ไปเช็กปลั๊กไฟ / สาย LAN${par ? ` ที่ ${esc(par.name)} พอร์ต ${esc(d.upPort)}` : ""}</div>` : d.upSpeed && d.upSpeed < 1000 ? `<div class="pwarn w">ลิงก์ขึ้นได้แค่ ${d.upSpeed} Mbps · เปลี่ยนสาย / เข้าหัว RJ45 ใหม่${par ? ` (${esc(par.name)} พอร์ต ${esc(d.upPort)})` : ""}</div>` : ""}
    <div class="dgrid" data-dtab="${detTab}">
      <div class="dcol"><div class="dkv">${kv("ต่อขึ้นไปที่", par ? `${esc(par.name)} · พอร์ต ${esc(d.upPort)}${d.upOwn ? " ↔ " + esc(d.upOwn) : ""}${d.upSpeed ? " · " + spdTxt(d.upSpeed) : ""}` : "เราเตอร์")}${kv("ออนไลน์มาแล้ว", d.online ? esc(d.uptime || "—") : "—")}${kv("Uptime 30 วัน", up)}${kv("CPU / RAM", d.online ? `${d.cpu}% / ${d.mem}%` : "—")}${kv("เครื่องที่ต่อ", String(kids.length))}${kv("เฟิร์มแวร์", `${esc(d.fw || "—")}${d.upgrade ? ' <span class="warn-t">มีใหม่</span>' : " ✓"}`)}</div>
        <h4>ทราฟฟิกที่ผ่าน <span class="fine">${netRange === "7" ? "7 วัน" : "24 ชม."}</span></h4><div class="lcw">${v ? lineChart([{ n: d.name, c: "#3b6cff", area: 1, v, fmt: (x) => x.toFixed(2) + " Mbps" }], { w: 460, h: 160 }) : ""}</div></div>
      <div class="dcol">${hw || `<h4>เครื่องที่ต่ออยู่</h4>`}</div>
      <div class="dcol"><h4>เครื่องที่ต่ออยู่ ${kids.length}</h4>${kids.map((c) => `<div class="pcl clk" data-ncl="${esc(c.mac)}"><span class="pp">${c.wifi ? (c.rssi ? c.rssi + " dBm" : "Wi-Fi") : "พอร์ต " + c.port}</span><span><b>${esc(c.name)}</b><small>${c.group ? c.group.length + " MAC" : esc(c.ip || c.mac)}${c.wifi && c.ch ? ` · ${band(c)} ช่อง ${c.ch}` : ""}${c.dRate ? " · ตอนนี้ " + fmtRate(c.dRate) : ""}</small></span><span class="mono">${fmtBytes(c.down + c.up)}</span></div>`).join("") || `<p class="fine">ไม่มีเครื่องต่ออยู่ตอนนี้</p>`}
        <h4>ออนไลน์ 24 ชม.</h4>${onlineStrip((omHist.events || []).filter((e) => e.dev === d.name), d.online)}
        <h4>เหตุการณ์ล่าสุด</h4>${evs.map((e) => `<div class="pev"><span class="d" style="background:${e.kind === "down" ? "var(--bad)" : e.kind === "slow" ? "#f59e0b" : "var(--ok)"}"></span><span><b>${({ down: "หลุด", up: "กลับมาออนไลน์", slow: "ลิงก์ช้าลง", fast: "ลิงก์เร็วขึ้น" })[e.kind] || e.kind}</b>${e.kind === "up" && e.note ? ` · หลุดไป ${Math.max(1, Math.round(+e.note / 60))} นาที` : e.note && e.kind !== "up" ? ` · ${esc(e.note)}` : ""}</span><span class="fine">${new Date(e.at).toLocaleDateString("th-TH", { day: "numeric", month: "short" })} ${hhmm(e.at)}</span></div>`).join("") || `<p class="fine">ยังไม่มี (เก็บตั้งแต่ติดตั้งแอป)</p>`}</div>
    </div>`;
}
function detCl(s, c) {
  const sib = siblingsOf(s, c), g = sib.length > 1, dev = s.devices.find((d) => d.name === c.via), p = pcOf(c), fs = (omHist.firstSeen || {})[c.mac];
  const name = g ? (clientGroups(s).find((x) => x.group && x.group.some((y) => y.mac === c.mac)) || c).name : c.name;
  const kv = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  const ser = (i) => netTr.slots.map((x) => { const v = sib.reduce((a, y) => a + (x.cl && x.cl[y.mac] ? x.cl[y.mac][i] : 0), 0); return x.st === "none" ? null : (v * 8) / 1e6; });
  return `<div class="dhd"><span class="pic">${ic(c.wifi ? "wifi" : g && /^เราเตอร์/.test(name) ? "globe" : p ? "monitor" : "lan")}</span><div><b>${esc(name)}</b><small><span class="mono">${esc(c.ip || "ไม่มี IP")}</span> · <span class="mono">${esc(c.mac)}</span></small></div><span class="sp"></span>${p ? `<button class="primary sm" type="button" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button><button class="ghost sm" type="button" data-ninfo="${esc(p.ip)}">ข้อมูลเครื่อง</button>` : ""}<button type="button" class="nx" data-nx aria-label="ปิด">${ic("x")}</button></div>
    <div class="ploc">${ic("pin")}<span>ต่ออยู่ที่ ${dev ? `<a href="#" data-ndev="${esc(dev.mac)}">${esc(c.via)}</a>` : esc(c.via || "—")}${c.wifi ? ` · Wi-Fi ${esc(c.ssid || "")} · สัญญาณ ${c.rssi} dBm (${c.rssi >= -65 ? "ดี" : c.rssi >= -75 ? "พอใช้" : "อ่อน — อยู่ไกล AP"})` : c.port ? ` · <b>พอร์ต ${c.port}</b>` : ""}</span></div>
    <div class="dgrid two">
      <div class="dcol"><div class="dkv">${kv("เน็ตตอนนี้", c.dRate || c.uRate ? `↓ ${fmtRate(c.dRate)} · ↑ ${fmtRate(c.uRate)}` : "—")}${kv("ใช้ไปแล้ว", `↓ ${fmtBytes(c.down)} · ↑ ${fmtBytes(c.up)}`)}${kv("ต่อมาแล้ว", fmtSec(c.uptime) || "—")}${kv("เห็นครั้งแรก", fs ? new Date(fs).toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hhmm(fs) : "—")}${c.wifi ? kv("ช่อง / ความเร็ว", `${c.ch || "—"}${c.rate ? " · " + c.rate + " Mbps" : ""}`) : ""}${kv("ประเภท", esc(c.kind || (c.wifi ? "Wi-Fi" : "สาย LAN")))}</div>
        <h4>ตั้งชื่อเครื่องนี้ <span class="fine">เห็นทุกเครื่องของคุณ</span></h4><div class="pren"><input id="ndAlias" value="${esc(isMacName(c.name) ? "" : c.name)}" placeholder="เช่น ปริ้นเตอร์ห้องธุรการ" maxlength="60"><button class="primary sm" type="button" id="ndAliasSave">บันทึก</button></div>
        ${g ? `<h4>MAC บนพอร์ตเดียวกัน ${sib.length} <span class="fine">น่าจะเป็นอุปกรณ์ตัวเดียว</span></h4>${sib.map((x) => `<div class="pcl"><span class="pp">${x.mac === c.mac ? "หลัก" : "MAC"}</span><span><b class="mono">${esc(x.mac)}</b><small>${esc(x.ip || "ไม่มี IP")}</small></span><span class="mono">${fmtBytes(x.down + x.up)}</span></div>`).join("")}` : ""}</div>
      <div class="dcol"><h4>การใช้เน็ต <span class="fine">${netRange === "7" ? "7 วัน" : "24 ชม."}</span></h4><div class="lcw">${netTr && netTr.slots ? lineChart([{ n: "ดาวน์โหลด", c: "#3b6cff", area: 1, v: ser(0), fmt: (v) => v.toFixed(2) + " Mbps" }, { n: "อัปโหลด", c: "#0d9488", v: ser(1), fmt: (v) => v.toFixed(2) + " Mbps" }], { w: 620, h: 200 }) : ""}</div></div>
    </div>`;
}
function netPaintPanel() {
  const s = curSite(), pan = $("#npan"), det = $("#ndetail"); if (!s || !pan) return;
  if (document.activeElement && document.activeElement.id === "ndAlias") return;
  const [k, id] = [netSel.split(":")[0], netSel.slice(netSel.indexOf(":") + 1)];
  const d = k === "dev" && s.devices.find((x) => x.mac === id), c = k === "cl" && (s.clients || []).find((x) => x.mac === id);
  if (!d && !c) netSel = "";
  pan.innerHTML = panIss(s);
  if (det) {
    const key = netSel || "", same = det.dataset.k === key;
    det.dataset.k = key; det.hidden = !key; det.innerHTML = d ? detDev(s, d) : c ? detCl(s, c) : "";
    if (key && !same) { det.classList.remove("pin"); void det.offsetWidth; det.classList.add("pin"); }
  }
  const sv = $("#ndAliasSave"); if (sv && c) sv.onclick = async () => { try { om = await api("/api/omada", { alias: { mac: c.mac, name: $("#ndAlias").value.trim() } }); toast("บันทึกชื่อแล้ว"); renderNet(); } catch (x) { toast(x.message, true); } };
  const hm = d ? d.mac : c ? ((s.devices.find((x) => x.name === c.via) || {}).mac || "") : "";
  $$("#nmap [data-netdev]").forEach((g) => g.classList.toggle("nsel", g.dataset.netdev === hm));
  $$("#npan [data-ndev], #omDvt [data-ndev]").forEach((r) => r.classList.toggle("sel", r.dataset.ndev === hm));
  $$("#ntb tr[data-ncl]").forEach((r) => r.classList.toggle("sel", !!((c && siblingsOf(s, c).some((x) => x.mac === r.dataset.ncl)) || (d && r.dataset.via === d.name))));
}
function netPanVis() { const p = $("#ndetail"); if (!p || p.hidden) return; const r = p.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight - 200) p.scrollIntoView({ behavior: "smooth", block: "start" }); }
function panDev(s, d) {
  const cg = clientGroups(s), kids = cg.filter((c) => c.via === d.name), up = (() => { let a = 0, b = 0; Object.entries(omHist.days || {}).forEach(([k, v]) => { if (k.endsWith("|" + d.mac)) { a += v[0]; b += v[1]; } }); return b ? ((a / b) * 100).toFixed(1) + "%" : "—"; })();
  const par = s.devices.find((x) => (x.ports || []).some((q) => q.peer === d.name && String(q.port) === String(d.upPort)));
  const evs = (omHist.events || []).filter((e) => e.dev === d.name).sort((a, b) => b.at - a.at).slice(0, 6);
  const st = !d.online ? `<span class="wchip bad">หลุด${d.lastSeen ? " ตั้งแต่ " + hhmm(d.lastSeen) : ""}</span>` : d.upSpeed && d.upSpeed < 1000 ? `<span class="wchip mid">ต่อแค่ ${d.upSpeed} Mbps</span>` : `<span class="wchip ok">ปกติ</span>`;
  const row = (k, v) => (v ? `<div><span>${k}</span><b>${v}</b></div>` : "");
  const v = netTr && netTr.slots ? netTr.slots.map((x) => (x.dev && x.dev[d.mac] != null ? (x.dev[d.mac] * 8) / 1e6 : null)) : null;
  const wifi = kids.filter((c) => c.wifi), band = (c) => (c.ch > 14 ? "5G" : "2.4G");
  let body = "";
  if (d.type === "switch" && (d.ports || []).length) {
    body += `<div class="psub">พอร์ต ${d.ports.filter((p) => p.up).length}/${d.ports.length} · PoE ${(d.poeW || 0).toFixed(1)} W · กดพอร์ตดูรายละเอียด</div>${swPanel(d)}${portInfo(s, d)}
      <table class="ptbl"><thead><tr><th>#</th><th>ต่อกับ</th><th>ลิงก์</th><th>PoE</th><th>ส่ง / รับ</th></tr></thead><tbody>${d.ports.map((p) => `<tr class="clk ${String(p.port) === netSelPort ? "sel" : ""} ${p.up ? "" : "off"}" data-nport="${esc(d.mac)}|${p.port}"><td class="mono">${p.port}</td><td>${p.peer ? esc(p.peer) : p.up ? "ไม่รู้ชื่อ" : '<span class="fine">ว่าง</span>'}${p.name ? `<small>${esc(p.name)}</small>` : ""}</td><td class="mono ${p.up && p.speed < 1000 ? "warn-t" : ""}">${p.up ? spdTxt(p.speed) : "—"}</td><td class="mono">${p.poe ? p.poe.toFixed(1) + "W" : ""}</td><td class="mono">${p.up ? `${fmtRate(p.txRate)} / ${fmtRate(p.rxRate)}` : ""}</td></tr>`).join("")}</tbody></table>`;
  }
  if (d.type === "ap") {
    body += `<div class="psub">วิทยุ Wi-Fi · ใช้ช่องสัญญาณรวมทั้งไซต์ ${s.chUtil || 0}%</div><table class="ptbl"><thead><tr><th>ย่าน</th><th>ช่อง</th><th>กว้าง</th><th>กำลังส่ง</th><th>เครื่อง</th></tr></thead><tbody>${(d.radios || []).map((r) => `<tr class="${r.on ? "" : "off"}"><td><b>${esc(r.band)}</b>${r.on ? "" : ' <small class="fine">ปิดอยู่</small>'}</td><td class="mono">${r.ch || "—"}</td><td class="mono">${esc(r.width || "—")}</td><td class="mono">${r.power ? r.power + " dBm" : "—"}</td><td class="mono">${wifi.filter((c) => band(c) === (r.band.startsWith("5") ? "5G" : "2.4G")).length}</td></tr>`).join("") || `<tr><td colspan="5" class="fine">${d.online ? "ไม่มีข้อมูลวิทยุ" : "อุปกรณ์หลุดอยู่"}</td></tr>`}</tbody></table>
      ${wifi.length ? `<p class="fine pnone">สัญญาณเฉลี่ย ${Math.round(wifi.reduce((a, c) => a + (c.rssi || 0), 0) / wifi.length)} dBm · อ่อน (ต่ำกว่า -75) ${wifi.filter((c) => c.rssi && c.rssi < -75).length} เครื่อง</p>` : ""}`;
  }
  return `<div class="pc-h"><h3>ข้อมูลอุปกรณ์</h3><button type="button" class="nx" data-nx aria-label="ปิด">${ic("x")}</button></div><div class="npb">
    <div class="pdh"><span class="pic">${ic(d.type === "ap" ? "wifi" : "lan")}</span><div><b>${esc(d.name)}</b><small>${esc(d.model)}</small>${st}</div></div>
    ${!d.online ? `<div class="pwarn">หลุดมา${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""} · ไปเช็กปลั๊กไฟ / สาย LAN${par ? ` ที่ ${esc(par.name)} พอร์ต ${esc(d.upPort)}` : ""}</div>` : d.upSpeed && d.upSpeed < 1000 ? `<div class="pwarn w">ลิงก์ขึ้นได้แค่ ${d.upSpeed} Mbps · เปลี่ยนสาย / เข้าหัว RJ45 ใหม่${par ? ` (${esc(par.name)} พอร์ต ${esc(d.upPort)})` : ""}</div>` : ""}
    <div class="pkv3">${row("IP", `<span class="mono">${esc(d.ip)}</span>`)}${row("MAC", `<span class="mono">${esc(d.mac)}</span>`)}${row("ต่อขึ้นไปที่", par ? `${esc(par.name)} พอร์ต ${esc(d.upPort)}${d.upOwn ? " ↔ " + esc(d.upOwn) : ""}${d.upSpeed ? " · " + spdTxt(d.upSpeed) : ""}` : "เราเตอร์")}${row("ออนไลน์มาแล้ว", d.online ? esc(d.uptime || "—") : "—")}${row("Uptime 30 วัน", up)}${row("CPU / RAM", d.online ? `${d.cpu}% / ${d.mem}%` : "—")}${row("เครื่องที่ต่อ", `${kids.length}${d.type === "ap" ? "" : ` (สาย ${kids.filter((c) => !c.wifi).length})`}`)}${row("เฟิร์มแวร์", `${esc(d.fw || "—")}${d.upgrade ? ' <span class="warn-t">· มีใหม่</span>' : " ✓"}`)}</div>
    <div class="psub">ทราฟฟิกที่ผ่านอุปกรณ์ ${netRange === "7" ? "7 วัน" : "24 ชม."}</div><div class="lcw">${v ? lineChart([{ n: d.name, c: "#3b6cff", area: 1, v, fmt: (x) => x.toFixed(2) + " Mbps" }], { w: 420, h: 140 }) : ""}</div>
    ${body}
    <div class="psub">เครื่องที่ต่ออยู่ ${kids.length}</div>${kids.map((c) => `<div class="pcl clk" data-ncl="${esc(c.mac)}"><span class="pp">${c.wifi ? (c.rssi ? c.rssi + " dBm" : "Wi-Fi") : "พอร์ต " + c.port}</span><span><b>${esc(c.name)}</b><small>${c.group ? c.group.length + " MAC" : esc(c.ip || c.mac)}${c.wifi && c.ch ? ` · ${band(c)} ช่อง ${c.ch}` : ""}${c.dRate ? " · ตอนนี้ " + fmtRate(c.dRate) : ""}</small></span><span class="mono">${fmtBytes(c.down + c.up)}</span></div>`).join("") || `<p class="fine pnone">ไม่มีเครื่องต่ออยู่ตอนนี้</p>`}
    <div class="psub">เหตุการณ์ล่าสุด</div>${evs.map((e) => `<div class="pev"><span class="d" style="background:${e.kind === "down" ? "var(--bad)" : e.kind === "slow" ? "#f59e0b" : e.kind === "new" ? "var(--acc)" : "var(--ok)"}"></span><span><b>${({ down: "หลุด", up: "กลับมาออนไลน์", slow: "ลิงก์ช้าลง", fast: "ลิงก์เร็วขึ้น" })[e.kind] || e.kind}</b>${e.kind === "up" && e.note ? ` · หลุดไป ${Math.max(1, Math.round(+e.note / 60))} นาที` : e.note && e.kind !== "up" ? ` · ${esc(e.note)}` : ""}</span><span class="fine">${new Date(e.at).toLocaleDateString("th-TH", { day: "numeric", month: "short" })} ${hhmm(e.at)}</span></div>`).join("") || `<p class="fine pnone">ยังไม่มีเหตุการณ์ (เก็บตั้งแต่ติดตั้งแอป)</p>`}
    <div class="pact"><button type="button" class="ghost sm" data-nomada>${ic("ext")}เปิดใน Omada</button></div></div>`;
}
function panCl(s, c) {
  const sib = siblingsOf(s, c), g = sib.length > 1, dev = s.devices.find((d) => d.name === c.via), p = pcOf(c), fs = (omHist.firstSeen || {})[c.mac];
  const name = g ? (clientGroups(s).find((x) => x.group && x.group.some((y) => y.mac === c.mac)) || c).name : c.name;
  const chart = netTr && netTr.slots ? lineChart([{ n: "ดาวน์โหลด", c: "#3b6cff", area: 1, v: netTr.slots.map((x) => { const v = sib.reduce((a, y) => a + ((x.cl && x.cl[y.mac]) ? x.cl[y.mac][0] : 0), 0); return x.st === "none" ? null : (v * 8) / 1e6; }), fmt: (v) => v.toFixed(2) + " Mbps" }, { n: "อัปโหลด", c: "#0d9488", v: netTr.slots.map((x) => { const v = sib.reduce((a, y) => a + ((x.cl && x.cl[y.mac]) ? x.cl[y.mac][1] : 0), 0); return x.st === "none" ? null : (v * 8) / 1e6; }), fmt: (v) => v.toFixed(2) + " Mbps" }], { w: 380, h: 150 }) : "";
  return `<div class="pc-h"><h3>ข้อมูลเครื่อง</h3><button type="button" class="nx" data-nx aria-label="ปิด">${ic("x")}</button></div><div class="npb">
    <div class="pdh"><span class="pic">${ic(c.wifi ? "wifi" : g && /^เราเตอร์/.test(name) ? "globe" : p ? "monitor" : "lan")}</span><div><b>${esc(name)}</b><small>${esc(c.ip || "ไม่มี IP")} · <span class="mono">${esc(c.mac)}</span></small></div></div>
    <div class="ploc">${ic("pin")}<span>ต่ออยู่ที่ ${dev ? `<a href="#" data-ndev="${esc(dev.mac)}">${esc(c.via)}</a>` : esc(c.via || "—")}${c.wifi ? ` · Wi-Fi ${esc(c.ssid || "")} · ${c.rssi} dBm (${c.rssi >= -65 ? "ดี" : c.rssi >= -75 ? "พอใช้" : "อ่อน"})` : c.port ? ` · <b>พอร์ต ${c.port}</b>` : ""}</span></div>
    <div class="pkv2"><div><span>เน็ตตอนนี้</span><b>${c.dRate || c.uRate ? `↓${fmtRate(c.dRate)}` : "—"}</b></div><div><span>ใช้ไปแล้ว</span><b>↓${fmtBytes(c.down)} ↑${fmtBytes(c.up)}</b></div><div><span>ต่อมาแล้ว</span><b>${fmtSec(c.uptime) || "—"}</b></div><div><span>เห็นครั้งแรก</span><b class="sm">${fs ? new Date(fs).toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hhmm(fs) : "—"}</b></div></div>
    ${chart ? `<div class="psub">การใช้เน็ต ${netRange === "7" ? "7 วัน" : "24 ชม."}</div><div class="lcw">${chart}</div>` : ""}
    ${g ? `<div class="psub">MAC บนพอร์ตเดียวกัน ${sib.length} · น่าจะเป็นอุปกรณ์ตัวเดียว</div>${sib.map((x) => `<div class="pcl"><span class="pp">${x.mac === c.mac ? "หลัก" : "MAC"}</span><span><b class="mono">${esc(x.mac)}</b><small>${esc(x.ip || "ไม่มี IP")}</small></span><span class="mono">${fmtBytes(x.down + x.up)}</span></div>`).join("")}` : ""}
    <div class="psub">ตั้งชื่อเครื่องนี้</div><div class="pren"><input id="ndAlias" value="${esc(isMacName(c.name) ? "" : c.name)}" placeholder="เช่น ปริ้นเตอร์ห้องธุรการ" maxlength="60"><button class="primary sm" type="button" id="ndAliasSave">บันทึก</button></div>
    ${p ? `<div class="pact"><button class="primary sm" type="button" data-go="${esc(p.ip)}" data-name="${esc(disp(p))}" ${p.online ? "" : "disabled"}>${t("remote")}</button><button class="ghost sm" type="button" data-ninfo="${esc(p.ip)}">ดูข้อมูลเครื่อง</button></div>` : ""}</div>`;
}
function netTopHtml(s) {
  const cg = clientGroups(s), live = cg.some((c) => c.dRate || c.uRate), top = cg.slice().sort((a, b) => (live ? (b.dRate || 0) + (b.uRate || 0) - ((a.dRate || 0) + (a.uRate || 0)) : b.down + b.up - (a.down + a.up))).slice(0, 8), mx = Math.max(1, ...top.map((c) => (live ? (c.dRate || 0) + (c.uRate || 0) : c.down + c.up)));
  return `<div class="pc-h"><h3>${ic("flame")} ใครใช้เน็ตเยอะ${live ? "ตอนนี้" : ""}</h3><span class="fine">${live ? "อัปเดตทุก 30 วิ" : "ยอดตั้งแต่ต่อรอบนี้ · ความเร็วตอนนี้จะขึ้นในรอบถัดไป"}</span></div>
    ${top.map((c, i) => { const v = live ? (c.dRate || 0) + (c.uRate || 0) : c.down + c.up; return `<div class="ntr clk" data-ncl="${esc(c.mac)}"><span class="fine">${i + 1}</span><span class="nm"><b>${esc(c.name)}</b><small>${esc(c.via || "")}${c.wifi ? " · Wi-Fi" : c.port ? " · พอร์ต " + c.port : ""}</small></span><span class="kbar"><i style="width:${Math.max(2, (v / mx) * 100)}%"></i></span><span class="mono">${live ? fmtRate(v) : fmtBytes(v)}</span></div>`; }).join("") || `<p class="fine pnone">ยังไม่มีเครื่องต่อ</p>`}`;
}
function netWanHtml() {
  const sl = netTr && netTr.slots, st = { ok: "ปกติ", slow: "ช้า", down: "หลุด", none: "ไม่มีข้อมูล" };
  return `<div class="nctop"><span class="lgd"><span><i style="background:var(--acc)"></i>ดาวน์โหลด</span><span><i style="background:var(--up,#0d9488)"></i>อัปโหลด</span></span><span class="sp"></span>${rangeSeg()}</div>
    <div class="lcw">${sl ? lineChart([{ n: "ดาวน์โหลด", c: "var(--acc)", area: 1, v: sl.map((x) => (x.d == null ? null : (x.d * 8) / 1e6)), fmt: (v) => v.toFixed(1) + " Mbps" }, { n: "อัปโหลด", c: "var(--up,#0d9488)", v: sl.map((x) => (x.u == null ? null : (x.u * 8) / 1e6)), fmt: (v) => v.toFixed(1) + " Mbps" }], { unit: "Mbps" }) : `<div class="lcempty"><span>กำลังโหลดกราฟ…</span></div>`}</div>
    ${sl ? `<div class="nstrip sm" role="img" aria-label="สถานะเน็ตตามช่วงเวลา">${sl.map((x) => `<i class="${x.st}" title="${esc(slotLab(x.at))} · ${st[x.st]}"></i>`).join("")}</div><div class="nslg">${["ok", "slow", "down", "none"].map((k) => `<span><i class="${k}"></i>${st[k]}</span>`).join("")}</div>` : ""}`;
}
// ตัวเลขสรุปการใช้เน็ต (ซ้ายของกราฟ)
function netKpiHtml(s) {
  const w = s.wan || [], has = w[0] || w[1], sl = (netTr && netTr.slots) || [], day = new Date().toDateString();
  const today = sl.filter((x) => x.d != null && new Date(x.at).toDateString() === day);
  const pk = today.reduce((m, x) => (x.d > (m ? m.d : -1) ? x : m), null);
  const mb = (bps) => (bps * 8) / 1e6, big = has ? mb(w[0] || 0) : null;
  const num = big == null ? "—" : big >= 10 ? big.toFixed(0) : big >= 1 ? big.toFixed(1) : Math.round(big * 1000);
  const unit = big == null ? "" : big >= 1 ? "Mbps" : "kbps";
  return `<div class="nknow"><span class="lab">เน็ตตอนนี้ (ดาวน์โหลด)</span><div class="v"><b>${num}</b><span>${unit}</span></div><span class="up"><i></i>อัปโหลด ${has ? fmtRate(w[1] || 0) : "—"}</span></div>
    <div class="nkmini">
      <div><span>สูงสุดวันนี้</span><b>${pk ? mb(pk.d).toFixed(1) : "—"}${pk ? " <small>Mbps</small>" : ""}</b></div>
      <div><span>ช่วงใช้หนัก</span><b>${pk ? hhmm(pk.at) : "—"}</b></div>
      <div><span>เน็ตปกติ ${netRange === "7" ? "7 วัน" : "24 ชม."}</span><b class="${netTr && netTr.uptime != null && netTr.uptime < 99 ? "warn-t" : "ok-t"}">${netTr && netTr.uptime != null ? (netTr.uptime >= 99.95 ? "100" : netTr.uptime.toFixed(1)) + "%" : "—"}</b></div>
      <div><span>หลุดวันนี้</span><b class="${netTr && netTr.todayN ? "bad-t" : ""}">${netTr ? netTr.todayN || 0 : "—"} <small>ครั้ง</small></b></div>
    </div>`;
}
let netSort = ls("rd.netsort", "use");

// ---------- ตารางเครื่องที่ต่อ: กรอง / แบ่งหน้า / CSV (ใช้ร่วมสองค่าย) ----------
let clF = "all", clPage = 0, clPer = +ls("rd.clper", "25") || 25;
const clOk = (c) => clF === "all" || (clF === "wired" ? !c.wifi : clF === "wifi" ? c.wifi : c.wifi && c.rssi && c.rssi < -75);
function durShort(sec) { if (!sec || sec < 0) return "—"; const m = Math.floor(sec / 60), h = Math.floor(m / 60), d = Math.floor(h / 24); return d ? `${d} วัน ${h % 24} ชม.` : h ? `${h} ชม. ${m % 60} น.` : `${Math.max(1, m)} นาที`; }
function clTools(kind, all) { const n = (f) => all.filter((c) => f === "all" || (f === "wired" ? !c.wifi : f === "wifi" ? c.wifi : c.wifi && c.rssi && c.rssi < -75)).length, b = (f, l) => `<button type="button" data-clf="${f}" class="${clF === f ? "on" : ""}" aria-pressed="${clF === f}">${l} <b>${n(f)}</b></button>`;
  return `<div class="clseg" role="group" aria-label="กรองเครื่องที่ต่อ">${b("all", "ทั้งหมด")}${b("wired", "สาย")}${b("wifi", "Wi-Fi")}${b("weak", "สัญญาณอ่อน")}</div><button type="button" class="mtg" data-clcsv="${kind}" title="ส่งออกเป็นไฟล์ CSV">${ic("download")}CSV</button>`; }
function clPageSlice(list, pgSel) { const pages = Math.max(1, Math.ceil(list.length / clPer)); if (clPage >= pages) clPage = pages - 1; const a = clPage * clPer, out = list.slice(a, a + clPer), pg = $(pgSel);
  if (pg) pg.innerHTML = list.length ? `<span>แสดง ${a + 1}–${a + out.length} จาก ${list.length}</span><span class="sp"></span><span>แถวละ</span><div class="clseg">${[25, 50, 100].map((v) => `<button type="button" data-clper="${v}" class="${clPer === v ? "on" : ""}">${v}</button>`).join("")}</div><button type="button" class="pgb" data-clpg="-1" ${clPage ? "" : "disabled"} aria-label="หน้าก่อน">‹</button><span class="mono">${clPage + 1}/${pages}</span><button type="button" class="pgb" data-clpg="1" ${clPage < pages - 1 ? "" : "disabled"} aria-label="หน้าถัดไป">›</button>` : "";
  return { out, off: a }; }
let clLast = { kind: "", rows: [] };
function clCsv() { const r = clLast.rows; if (!r.length) return toast("ไม่มีข้อมูล", true); const h = ["ชื่อ", "IP", "MAC", "ต่ออยู่ที่", "สัญญาณ", "ใช้เน็ตตอนนี้", "ใช้ไปแล้ว (byte)", "ออนไลน์มา"], q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
  const csv = "﻿" + [h, ...r].map((x) => x.map(q).join(",")).join("\r\n"), a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" })); a.download = `เครื่องที่ต่อ-${clLast.kind}-${new Date().toISOString().slice(0, 10)}.csv`; document.body.appendChild(a); a.click(); a.remove(); toast(`ส่งออก ${r.length} แถวแล้ว`); }
document.addEventListener("click", (e) => { const t = e.target;
  const f = t.closest("[data-clf]"); if (f) { clF = f.dataset.clf; clPage = 0; return clRefresh(); }
  const p = t.closest("[data-clper]"); if (p) { clPer = +p.dataset.clper; lsSet("rd.clper", String(clPer)); clPage = 0; return clRefresh(); }
  const g = t.closest("[data-clpg]"); if (g) { clPage += +g.dataset.clpg; return clRefresh(); }
  if (t.closest("[data-clcsv]")) return clCsv(); });
function clRefresh() { if ($("#rjBody")) { const s = rjSites().find((x) => String(x.id) === rjSite); if (s) { $("#rjtb").innerHTML = rjRows(s); const tb = $("#rjClT"); if (tb) tb.innerHTML = clTools("Ruijie", s.clients); } return; } const s = curSite(); if (s) { $("#ntb").innerHTML = netTableRows(s); const tb = $("#omClT"); if (tb) tb.innerHTML = clTools("Omada", clientGroups(s)); netPaintPanel(); } }
function netTableRows(s) {
  const q = netTq.toLowerCase(), useOf = (c) => (c.dRate || 0) + (c.uRate || 0);
  const all = clientGroups(s), l = all.filter((c) => clOk(c) && (!q || [c.name, c.ip, c.mac, c.via, ...(c.group || []).map((g) => g.mac)].join(" ").toLowerCase().includes(q)));
  l.sort(netSort === "loc" ? (a, b) => String(a.via).localeCompare(String(b.via)) || (a.port || 0) - (b.port || 0) : (a, b) => useOf(b) - useOf(a) || b.down + b.up - (a.down + a.up));
  const mx = Math.max(1, ...l.map(useOf));
  const n = $("#ntN"); if (n) n.textContent = `${all.length} เครื่อง`;
  const f = $("#nusef"); if (f) f.textContent = (netSort === "loc" ? "เรียงตามที่ต่อ" : "เรียงจากใช้เน็ตตอนนี้มากสุด") + " · กดหัวคอลัมน์เพื่อเปลี่ยนการเรียง · กดแถวเพื่อดูเครื่องและพอร์ตที่ต่อ";
  $$(".ntbl [data-nsort]").forEach((b) => { b.classList.toggle("on", b.dataset.nsort === netSort); b.textContent = (b.dataset.nsort === "use" ? "ใช้เน็ตตอนนี้" : "ต่ออยู่ที่") + (b.dataset.nsort === netSort ? " ↓" : ""); });
  clLast = { kind: "Omada", rows: l.map((c) => [c.name, c.ip, c.mac, (c.via || "") + (!c.wifi && c.port ? " พอร์ต " + c.port : ""), c.wifi ? (c.rssi ? c.rssi + " dBm" : "Wi-Fi") : "สาย", fmtRate(useOf(c)), (c.down || 0) + (c.up || 0), durShort(c.uptime)]) };
  const pg = clPageSlice(l, "#omPg");
  return pg.out.map((c, i0) => { const i = i0 + pg.off; return `<tr class="clk" data-ncl="${esc(c.mac)}" data-via="${esc(c.via || "")}"><td class="rk">${i + 1}</td><td><b>${esc(c.name)}</b>${c.group ? `<small class="fine"> · ${c.group.length} MAC</small>` : c.wifi ? `<small class="fine"> · Wi-Fi</small>` : ""}</td><td class="mono">${esc(c.ip || "—")}</td><td><span class="nloc">${esc(c.via || "—")}${c.wifi ? "" : c.port ? ` · พอร์ต ${c.port}` : ""}</span></td><td class="${c.wifi && c.rssi && c.rssi < -75 ? "warn-t" : ""}">${c.wifi ? (c.rssi ? `${c.rssi} dBm` : "—") : "สาย"}</td><td class="r"><div class="nuse2"><span class="tr"><i style="width:${(useOf(c) / mx) * 100}%"></i></span><b>${useOf(c) ? fmtRate(useOf(c)) : "—"}</b></div></td><td class="r mono fine">${fmtBytes(c.down + c.up)}</td><td class="r fine">${esc(durShort(c.uptime))}</td></tr>`; }).join("") || `<tr><td colspan="7" class="fine">ไม่พบ</td></tr>`;
}
function netGoTab(tab) { netTab = tab; lsSet("rd.nettab", netTab); renderNet(); const el = document.querySelector("#netBody .ntabs"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
// ---------- v6: ซ้ายเลือก · ขวาดู (ไม่มีหน้าซ้อน ไม่ต้องกดย้อนกลับ) ----------
let netCur = { key: "ov", re: null }, netFlt = ls("rd.netflt", "all"), netOpen = (() => { try { return JSON.parse(ls("rd.netopen", "{}")) || {}; } catch { return {}; } })(), netSelPort = "";
const netQ = () => (($("#nlq") || {}).value || "").trim().toLowerCase();
function netDrawer(html, key, re) {
  const det = $("#ndet"); if (!det) return;
  const same = netCur.key === key;
  netCur = { key: key || "", re };
  det.innerHTML = `<div class="npane ${same ? "still" : ""}">${html}</div>`;
  det.querySelectorAll("[data-ndclose]").forEach((b) => b.remove());
  netDev = key && key.startsWith("dev:") ? key.slice(4) : "";
  if (!same) { const r = det.getBoundingClientRect(); if (r.top < 0) det.scrollIntoView({ block: "start", behavior: "smooth" }); }
  netListSel(); requestAnimationFrame(npgInk);
  return det;
}
function netSelect(key) {
  const [k, id] = [key.split(":")[0], key.slice(key.indexOf(":") + 1)];
  if (k === "ov") return netShowOv();
  if (k === "dev") { netSelPort = ""; return openNetDev(id); }
  if (k === "cl") return openNetClient(id);
}
function netBack() { netShowOv(); }
const netCloseAll = () => netShowOv();
function netShowOv() { const s = curSite(); if (!s) return; netDrawer(paneOv(s), "ov", () => netShowOv()); if (netSite + "|" + netRange !== netTrKey && netHyd !== netSite + "|" + netRange) hydrateTrend(); }
let netHyd = "";
function hydrateTrend() { netHyd = netSite + "|" + netRange; loadNetTrend().then(() => { if (netCur.key === "ov" && netCur.re) netCur.re(); }); }
function paneOv(s) {
  const iss = netIssues(s), hl = netHealth(s, iss), cl = clientGroups(s), ds = s.devices, on = ds.filter((d) => d.online).length;
  const nb = iss.filter((i) => i.lv === "bad").length, nw = iss.filter((i) => i.lv === "warn").length, ni = iss.length - nb - nw;
  const sl = netTr && netTr.slots ? netTr.slots : null, lastPing = sl && (sl.filter((x) => x.ping != null).slice(-1)[0] || {}).ping, down = siteAllOffJs(s);
  const spk = (v, c, h = 22) => { if (!v) return ""; const vv = v.filter((x) => x != null); if (vv.length < 6) return ""; const mx = Math.max(0.001, ...vv); return `<svg viewBox="0 0 120 ${h}" preserveAspectRatio="none"><path d="${v.map((x, i) => (x == null ? "" : (i && v[i - 1] != null ? "L" : "M") + ((i * 120) / (v.length - 1)).toFixed(1) + " " + (h - 2 - (x / mx) * (h - 5)).toFixed(1))).join("")}" fill="none" stroke="${c}" stroke-width="1.5" vector-effect="non-scaling-stroke"/></svg>`; };
  const ring = (() => { const r = 46, c = 2 * Math.PI * r; return `<svg width="112" height="112" viewBox="0 0 112 112"><circle cx="56" cy="56" r="${r}" fill="none" stroke="#ffffff1a" stroke-width="10"/><circle cx="56" cy="56" r="${r}" fill="none" stroke="${hl.col}" stroke-width="10" stroke-linecap="round" style="--c:${c.toFixed(1)}" class="h7ring" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - hl.v / 100)).toFixed(1)}" transform="rotate(-90 56 56)"/></svg>`; })();
  const evs = (netTr && netTr.events) || [], downs = evs.filter((e) => e.kind === "netdown" && Date.now() - e.at < 7 * 864e5).length;
  const hero = `<div class="hero7"><div class="h7rg">${ring}<b>${hl.v}</b><small>/100</small></div><div class="h7r">
    <div class="h7t"><h2>${esc(s.name)}</h2><span class="h7pl ${hl.v >= 90 ? "" : hl.v >= 50 ? "w" : "b"}">${hl.lab}${nb ? ` · ${nb} วิกฤต` : nw ? ` · ${nw} เตือน` : ""}</span><span class="h7pl ${down ? "b" : ""}">${down ? "เน็ต/ไฟที่โรงเรียนหลุด" : `เน็ตใช้งานได้${lastPing != null ? ` · ping ${Math.round(lastPing)} ms` : ""}`}</span><span class="sp"></span><span class="h7up">อัปเดต ${om.snap && om.snap.at ? ago(new Date(om.snap.at).toISOString()) : "—"}</span></div>
    <div class="h7s"><button type="button" data-nk="dev"><span>อุปกรณ์ออนไลน์</span><b class="${on < ds.length ? "bad" : ""}">${on}/${ds.length}</b><small>Switch ${ds.filter((d) => d.type === "switch").length} · AP ${ds.filter((d) => d.type === "ap").length}</small></button>
      <button type="button" data-nk="cli"><span>เครื่องที่ต่อ</span><b>${cl.length}</b>${spk(sl && sl.map((x) => x.c), "#93c5fd") || `<small>สาย ${cl.filter((c) => !c.wifi).length} · Wi-Fi ${cl.filter((c) => c.wifi).length}</small>`}</button>
      <button type="button" data-nk="wan"><span>ใช้เน็ตตอนนี้</span><b>${s.wan && (s.wan[0] || s.wan[1]) ? fmtRate(s.wan[0]) : "—"}</b>${spk(sl && sl.map((x) => x.d), "#93c5fd") || `<small>${s.wan && (s.wan[0] || s.wan[1]) ? "ขึ้น " + fmtRate(s.wan[1]) : "หาพอร์ตเราเตอร์ไม่เจอ"}</small>`}</button>
      <button type="button" data-nk="poe"><span>ไฟ PoE</span><b>${(s.poeW || 0).toFixed(1)} W</b><small>พอร์ตใช้ ${(s.ports || [0])[0]}/${(s.ports || [0, 0])[1]}</small></button>
      <button type="button" data-ngo="watch"><span>Uptime ${netRange === "7" ? "7 วัน" : "24 ชม."}</span><b>${netTr && netTr.uptime != null ? netTr.uptime.toFixed(1) + "%" : "—"}</b><small>${downs ? `เน็ตหลุด ${downs} ครั้ง (7 วัน)` : "ไม่มีเน็ตหลุด"}</small></button></div></div></div>`;
  const col = { bad: "var(--bad)", warn: "#f59e0b", info: "var(--acc)" };
  const issCard = `<section class="pcard"><div class="pc-h"><h3>${ic("wrench")} ต้องดูแล</h3><span class="fine">เรียงจากเร่งด่วน</span></div>
    <div class="sev7"><button type="button" class="b" data-nk="issue"><b>${nb}</b><span>วิกฤต</span></button><button type="button" class="w" data-nk="issue"><b>${nw}</b><span>เตือน</span></button><button type="button" class="i" data-nk="issue"><b>${ni}</b><span>แจ้งให้ทราบ</span></button></div>
    ${iss.map((i) => { const tm = i.at ? new Date(i.at) : null; return `<div class="it7 clk" ${i.mac ? `data-ndev="${esc(i.mac)}"` : i.cmac ? `data-ncl="${esc(i.cmac)}"` : i.tab ? `data-ntab="${i.tab}"` : ""}><i style="background:${col[i.lv]}"></i><span><b>${esc(i.t)}</b><small>${esc(i.h)}</small></span><span class="tm">${tm ? hhmm(i.at) + `<small>${esc(ago(tm.toISOString()))}</small>` : ""}</span></div>`; }).join("") || `<div class="dempty">${ic("check")}<span>ไม่มีอะไรต้องแก้ตอนนี้</span></div>`}</section>`;
  const top = cl.slice().sort((a, b) => (b.dRate || 0) + (b.uRate || 0) - ((a.dRate || 0) + (a.uRate || 0)) || b.down + b.up - (a.down + a.up)).slice(0, 4), live = top.some((c) => c.dRate || c.uRate), tmx = Math.max(1, ...top.map((c) => (live ? (c.dRate || 0) + (c.uRate || 0) : c.down + c.up)));
  const wanCard = `<section class="pcard"><div class="pc-h"><h3>${ic("download")} ความเร็วอินเทอร์เน็ต</h3><span class="lgd"><span><i style="background:#3b6cff"></i>ลง</span><span><i style="background:#0d9488"></i>ขึ้น</span></span>${rangeSeg()}</div>
    <div class="lcw">${sl ? lineChart([{ n: "ดาวน์โหลด", c: "#3b6cff", area: 1, v: sl.map((x) => (x.d == null ? null : (x.d * 8) / 1e6)), fmt: (v) => v.toFixed(1) + " Mbps" }, { n: "อัปโหลด", c: "#0d9488", v: sl.map((x) => (x.u == null ? null : (x.u * 8) / 1e6)), fmt: (v) => v.toFixed(1) + " Mbps" }], { w: 640, h: 200 }) : `<div class="lcempty" style="height:140px"><span>กำลังโหลด…</span><i></i></div>`}</div>
    ${sl ? `<div class="nstrip sm">${sl.map((x) => `<i class="${x.st}" title="${esc(slotLab(x.at))} · ${({ ok: "ปกติ", slow: "ช้า", down: "หลุด", none: "ไม่มีข้อมูล" })[x.st]}"></i>`).join("")}</div><p class="fine wanlg">แถบล่าง = สถานะเน็ตโรงเรียน · เขียว ปกติ · เหลือง ช้า · แดง หลุด · ลาย ไม่มีข้อมูล</p>` : ""}
    <div class="top7"><b>${live ? "ใช้เน็ตมากสุดตอนนี้" : "ใช้เน็ตมากสุด (ตั้งแต่ต่อรอบนี้)"}</b>${top.map((c) => { const v = live ? (c.dRate || 0) + (c.uRate || 0) : c.down + c.up; return `<div class="clk" data-ncl="${esc(c.mac)}"><span>${esc(c.name)}</span><span class="kbar"><i style="width:${Math.max(2, (v / tmx) * 100)}%"></i></span><span class="mono">${live ? fmtRate(v) : fmtBytes(v)}</span></div>`; }).join("") || `<p class="fine">ยังไม่มีเครื่องต่อ</p>`}</div></section>`;
  const issMac = new Set(iss.filter((i) => i.lv !== "info").map((i) => i.mac).filter(Boolean));
  const dcards = ds.map((d) => {
    const kids = cl.filter((c) => c.via === d.name).length, st = !d.online ? "bad" : issMac.has(d.mac) ? "warn" : "";
    const v = sl ? sl.map((x) => (x.dev && x.dev[d.mac] != null ? (x.dev[d.mac] * 8) / 1e6 : null)) : null;
    return `<div class="dc7 ${st} clk" data-nsel="dev:${esc(d.mac)}"><div class="t"><span class="ic">${ic(d.type === "ap" ? "wifi" : "lan")}<i></i></span><div><b>${esc(d.name)}</b><small>${esc(d.model)} · ${esc(d.ip)}</small></div></div>
      ${d.type === "switch" && (d.ports || []).length ? `<div class="mp">${d.ports.map((p) => `<i class="${!p.up ? "" : p.speed >= 1000 ? "g" : "o"}" title="พอร์ต ${p.port}${p.peer ? " · " + esc(p.peer) : ""}"></i>`).join("")}</div>` : ""}
      <div class="m"><div><span>เครื่อง</span><b>${d.online ? kids : "—"}</b></div><div><span>${d.type === "switch" ? "พอร์ต" : "ช่อง"}</span><b>${d.type === "switch" ? `${(d.ports || []).filter((p) => p.up).length}/${(d.ports || []).length}` : (d.radios || []).map((r) => r.ch).join("/") || "—"}</b></div><div><span>${d.online ? "CPU" : "หลุดมา"}</span><b>${d.online ? d.cpu + "%" : d.lastSeen ? ago(new Date(d.lastSeen).toISOString()).replace("ที่แล้ว", "") : "—"}</b></div></div>
      ${d.online ? spk(v, "#3b6cff", 30) : ""}</div>`;
  }).join("");
  return `${hero}<div class="npg-g2 ovtop">${issCard}${wanCard}</div>
    <div class="sec7"><b>อุปกรณ์</b><span class="fine">กดการ์ดเพื่อเปิด · แถบสี = พอร์ตที่ใช้</span></div><div class="dg7">${dcards}</div>
    <div id="netWatch">${watchCard(s)}</div>
    <div class="npg-g2 ovtop"><section class="pcard"><div class="pc-h"><h3>ผังเครือข่ายสด</h3><span class="fine">คลิกอุปกรณ์เพื่อเลือก</span></div><div class="topowrap">${topoSvg(s)}</div></section>
      <div class="ovcol">${uptimeCard(s)}<section class="pcard"><div class="pc-h"><h3>${ic("bell")} แจ้งเตือน LINE</h3></div><div class="nnot">
      <label class="chk"><input type="checkbox" data-nn="down" ${om.notify && om.notify.down ? "checked" : ""}> อุปกรณ์หลุดเกิน 3 นาที และตอนกลับมา</label>
      <label class="chk"><input type="checkbox" data-nn="new" ${om.notify && om.notify.new ? "checked" : ""}> มีเครื่องใหม่เข้าวง</label>
      <label class="chk"><input type="checkbox" data-nn="morn" ${om.notify && om.notify.morn ? "checked" : ""}> สรุปทุกเช้า 08:00</label>
      <p class="fine">ส่งผ่าน LINE ที่ตั้งไว้ในแอป · ส่งจากเครื่องผู้ดูแลเครื่องเดียว ไม่ซ้ำ</p></div></section></div></div>
    <section class="pcard"><div class="ntabs">${[["hist", "clock", "ประวัติ 7 วัน"], ["fw", "download", "เฟิร์มแวร์"], ["aps", "wifi", "Access Point"]].map(([k, i, l]) => `<button type="button" data-ntab="${k}" class="${netTab === k ? "on" : ""}">${ic(i)}${l}</button>`).join("")}</div><div class="ntbody">${netTabBody(s)}</div></section>`;
}
// ---------- รายการซ้าย ----------
// หลาย MAC บนพอร์ตสายเดียวกัน = อุปกรณ์เดียว (เช่น เราเตอร์ที่มีหลายการ์ด / สวิตช์ไม่มีการจัดการ) → รวมเป็นแถวเดียว
const isMacName = (n) => /^([0-9A-F]{2}-){5}[0-9A-F]{2}$/i.test(String(n || ""));
function clientGroups(s) {
  const out = [], by = {};
  (s.clients || []).forEach((c) => { if (!c.wifi && c.port) { const k = c.via + "|" + c.port; (by[k] = by[k] || []).push(c); } else out.push(c); });
  Object.values(by).forEach((g) => {
    if (g.length === 1) return out.push(g[0]);
    const gw = g.find((c) => /\.1$/.test(c.ip || "")), named = g.find((c) => !isMacName(c.name));
    const main = gw || named || g.find((c) => c.ip) || g[0];
    out.push({ ...main, name: gw ? `เราเตอร์ (${gw.ip})` : named ? named.name : `อุปกรณ์ ${g.length} MAC`, group: g, down: g.reduce((a, c) => a + (c.down || 0), 0), up: g.reduce((a, c) => a + (c.up || 0), 0), dRate: g.reduce((a, c) => a + (c.dRate || 0), 0), uRate: g.reduce((a, c) => a + (c.uRate || 0), 0) });
  });
  return out;
}
const siblingsOf = (s, c) => (!c.wifi && c.port ? (s.clients || []).filter((x) => !x.wifi && x.via === c.via && x.port === c.port) : [c]);
function netListHtml(s) {
  const q = netQ(), m = (x) => !q || [x.name, x.ip, x.mac, x.model, ...(x.group || []).map((g) => g.mac + " " + (g.ip || ""))].join(" ").toLowerCase().includes(q), cl = clientGroups(s);
  const iss = netIssues(s), issMac = new Set(iss.map((i) => i.mac).filter(Boolean)), issCl = new Set(iss.map((i) => i.cmac).filter(Boolean));
  const weak = (c) => c.wifi && c.rssi && c.rssi < -75, fresh = new Set((omHist.events || []).filter((e) => e.kind === "new" && Date.now() - e.at < 86400000).map((e) => e.dev));
  const dRow = (d, n) => { const k = "dev:" + d.mac, st = !d.online ? "bad" : issMac.has(d.mac) ? "warn" : "";
    return `<div class="nrow" data-nsel="${esc(k)}">${n ? `<button type="button" class="ntw ${netOpen[d.mac] ? "open" : ""}" data-ntw="${esc(d.mac)}" aria-label="ย่อ/ขยาย">${ic("chevr")}</button>` : ""}<span class="nri">${ic(d.type === "ap" ? "wifi" : "lan")}<i class="${st}"></i></span><span class="nrt"><b>${esc(d.name)}</b><small>${esc(d.ip)} · ${d.online ? `${n} เครื่อง` : "หลุดอยู่"}${d.upSpeed && d.upSpeed < 1000 ? ` · ต่อแค่ ${d.upSpeed}M` : ""}</small></span><span class="nrm">${d.type === "switch" ? `${(d.ports || []).filter((p) => p.up).length}/${(d.ports || []).length}` : (d.radios || []).filter((r) => r.on).map((r) => "ch" + r.ch).join(" ")}</span></div>`; };
  const cRow = (c, sub) => { const k = "cl:" + c.mac, st = weak(c) ? "warn" : "";
    return `<div class="nrow ${sub ? "sub" : ""}" data-nsel="${esc(k)}"><span class="nri sm">${ic(c.wifi ? "wifi" : c.group && /^เราเตอร์/.test(c.name) ? "globe" : pcOf(c) ? "monitor" : "lan")}<i class="${st}"></i></span><span class="nrt"><b>${esc(c.name)}</b><small>${c.group ? `${c.group.length} MAC บนพอร์ตเดียวกัน` : esc(c.ip || c.mac)}${c.wifi ? ` · ${c.rssi} dBm` : c.port ? ` · พอร์ต ${c.port}` : ""}${fresh.has(c.name) ? " · ใหม่" : ""}</small></span><span class="nrm">${c.dRate ? fmtRate(c.dRate) : fmtBytes(c.down + c.up)}</span></div>`; };
  let h = "";
  if (netFlt === "cl" || netFlt === "issue") {
    const ds = netFlt === "issue" ? s.devices.filter((d) => (!d.online || issMac.has(d.mac)) && m(d)) : [];
    const cs = cl.filter((c) => m(c) && (netFlt === "cl" || weak(c) || fresh.has(c.name) || issCl.has(c.mac)));
    h += `<div class="ngrp">${netFlt === "issue" ? "มีปัญหา / ต้องดู" : "เครื่องที่ต่ออยู่"} · ${ds.length + cs.length}</div>` + ds.map((d) => dRow(d, 0)).join("") + cs.map((c) => cRow(c, 0)).join("");
    return h + (ds.length + cs.length ? "" : `<div class="nlempty">${ic("check")}<span>${netFlt === "issue" ? "ไม่มีอะไรต้องดู" : "ไม่พบ"}</span></div>`);
  }
  if (!q && netFlt === "all") h += `<div class="nrow" data-nsel="ov"><span class="nri">${ic("grid")}</span><span class="nrt"><b>ภาพรวมไซต์</b><small>สุขภาพ ${netHealth(s, iss).v} · ${s.devices.length} อุปกรณ์ · ${cl.length} เครื่อง</small></span><span class="nrm">${ic("chevr")}</span></div>`;
  const ds = s.devices.filter((d) => netFlt === "all" || (netFlt === "sw" && d.type === "switch") || (netFlt === "ap" && d.type === "ap"));
  const rows = ds.map((d) => { const kids = cl.filter((c) => c.via === d.name && m(c)); if (!m(d) && !kids.length) return ""; return dRow(d, kids.length) + (kids.length ? `<div class="nkids ${netOpen[d.mac] || q ? "open" : ""}">${kids.map((c) => cRow(c, 1)).join("")}</div>` : ""); }).join("");
  h += `<div class="ngrp">อุปกรณ์ Omada · ${ds.length}</div>${rows || `<div class="nlempty"><span>ไม่พบ</span></div>`}`;
  if (netFlt === "all") { const orphan = cl.filter((c) => !s.devices.some((d) => d.name === c.via) && m(c)); if (orphan.length) h += `<div class="ngrp">อื่นๆ</div>` + orphan.map((c) => cRow(c, 0)).join(""); }
  return h;
}
function netDrawList() { const s = curSite(), lb = $("#nlb"); if (!s || !lb) return; lb.innerHTML = netListHtml(s) + `<span class="nbar" id="nbar"></span>`; netListSel(true); }
function netListSel(instant) {
  const lb = $("#nlb"); if (!lb) return; let key = netCur.key;
  if (key.startsWith("cl:")) { const c = (curSite().clients || []).find((x) => "cl:" + x.mac === key); if (c && !lb.querySelector(`[data-nsel="${CSS.escape(key)}"]`)) { const d = curSite().devices.find((x) => x.name === c.via); if (d && !netOpen[d.mac]) { netOpen[d.mac] = 1; lsSet("rd.netopen", JSON.stringify(netOpen)); return netDrawList(); } } }
  if (key.startsWith("cl:") && !lb.querySelector(`[data-nsel="${CSS.escape(key)}"]`)) { const c = (curSite().clients || []).find((x) => "cl:" + x.mac === key); if (c) { const g = clientGroups(curSite()).find((x) => x.group && x.group.some((y) => y.mac === c.mac)); if (g) key = "cl:" + g.mac; } }
  lb.querySelectorAll(".nrow").forEach((r) => r.classList.toggle("sel", r.dataset.nsel === key));
  const sel = lb.querySelector(".nrow.sel"), bar = $("#nbar"); if (!bar) return;
  if (!sel) { bar.style.opacity = 0; return; }
  if (instant) bar.style.transition = "none";
  bar.style.opacity = 1; bar.style.top = sel.offsetTop + 6 + "px"; bar.style.height = sel.offsetHeight - 12 + "px";
  if (instant) requestAnimationFrame(() => (bar.style.transition = ""));
  const st = lb.scrollTop; if (sel.offsetTop < st || sel.offsetTop + sel.offsetHeight > st + lb.clientHeight) sel.scrollIntoView({ block: "nearest", behavior: "smooth" });
}
function netKpiSpark() {
  if (!netTr || !netTr.slots) return;
  const sp = (v, c) => { const vv = v.filter((x) => x != null); if (vv.length < 6) return ""; const mx = Math.max(0.001, ...vv); return `<svg viewBox="0 0 70 26" preserveAspectRatio="none"><path d="${v.map((x, i) => (x == null ? "" : (i && v[i - 1] != null ? "L" : "M") + ((i * 70) / (v.length - 1)).toFixed(1) + " " + (24 - (x / mx) * 20).toFixed(1))).join("")}" fill="none" stroke="${c}" stroke-width="1.4" vector-effect="non-scaling-stroke"/></svg>`; };
  const sl = netTr.slots, set = (k, h) => { const el = document.querySelector(`.nk[data-nk="${k}"] .nksp`); if (el) el.innerHTML = h; };
  set("cli", sp(sl.map((x) => x.c), "#3b6cff")); set("wan", sp(sl.map((x) => (x.d == null ? null : x.d)), "#3b6cff")); set("health", sp(sl.map((x) => (x.st === "none" ? null : x.st === "down" ? 0 : x.st === "slow" ? 60 : 100)), "#16a34a"));
}
function netKpis(s) {
  const iss = netIssues(s), hl = netHealth(s, iss), ds = s.devices, on = ds.filter((d) => d.online).length, cl = s.clients || [];
  const k = (key, lab, val, sub, cls) => `<button type="button" class="nk ${(key === "issue" && netFlt === "issue") || (key === "cli" && netFlt === "cl") || netCur.key === "kpi:" + key ? "on" : ""}" data-nk="${key}"><span class="nkt"><span>${lab}</span><b class="${cls || ""}">${val}</b><small>${sub}</small></span><span class="nksp"></span></button>`;
  return k("health", "สุขภาพ", hl.v, hl.lab, hl.v >= 90 ? "ok-t" : hl.v >= 50 ? "warn-t" : "bad-t") + k("issue", "ต้องดูแล", iss.length, iss.length ? "กดเพื่อกรอง" : "ไม่มี", iss.some((i) => i.lv === "bad") ? "bad-t" : iss.length ? "warn-t" : "") + k("dev", "อุปกรณ์ออนไลน์", `${on}/${ds.length}`, `Switch ${ds.filter((d) => d.type === "switch").length} · AP ${ds.filter((d) => d.type === "ap").length}`, on < ds.length ? "bad-t" : "ok-t") + k("cli", "เครื่องที่ต่อ", cl.length, `สาย ${cl.filter((c) => !c.wifi).length} · Wi-Fi ${cl.filter((c) => c.wifi).length}`) + k("wan", "ใช้เน็ตตอนนี้", s.wan && (s.wan[0] || s.wan[1]) ? fmtRate(s.wan[0]) : "—", s.wan && (s.wan[0] || s.wan[1]) ? "ขึ้น " + fmtRate(s.wan[1]) : "หาพอร์ตเราเตอร์ไม่เจอ") + k("poe", "ไฟ PoE", `${(s.poeW || 0).toFixed(1)} W`, `พอร์ตใช้ ${(s.ports || [0])[0]}/${(s.ports || [0, 0])[1]}`);
}
function swPanel(d) {
  const ps = d.ports || [];
  if (!ps.length) return `<p class="fine" style="padding:16px">${d.online ? "ไม่มีข้อมูลพอร์ต" : "อุปกรณ์หลุดอยู่ อ่านพอร์ตไม่ได้"}</p>`;
  const half = Math.ceil(ps.length / 2), used = ps.filter((p) => p.up).length;
  return `<div class="swp"><span class="swp-brand">${esc((d.model || "TP-LINK").split(" ")[0])}</span><div class="swp-ports" style="grid-template-columns:repeat(${half},minmax(44px,54px))">${ps.map((p, i) => { const c = !p.up ? "" : p.speed >= 1000 ? "g" : "m"; return `<button type="button" class="swpt ${c} ${String(p.port) === netSelPort ? "sel" : ""}" style="grid-row:${(i % 2) + 1}" data-nport="${esc(d.mac)}|${p.port}" title="${esc(`พอร์ต ${p.port}${p.up ? " · " + spdTxt(p.speed) : " · ว่าง"}${p.peer ? " · " + p.peer : ""}${p.poe ? ` · PoE ${p.poe.toFixed(1)} W` : ""}`)}"><b>${p.port}</b>${p.poe ? `<i class="swpoe">${ic("bolt")}</i>` : ""}</button>`; }).join("")}</div><div class="swp-sum">ใช้ ${used}/${ps.length}<br>PoE ${(d.poeW || 0).toFixed(1)} W</div></div>
    <div class="swp-lg"><span><i class="g"></i>1G ขึ้นไป</span><span><i class="m"></i>ช้ากว่า 1G</span><span><i></i>ว่าง</span><span>${ic("bolt")} จ่ายไฟ PoE</span><span class="fine">ไฟกะพริบ = มีข้อมูลวิ่ง · กดพอร์ตเพื่อเปิด</span></div>`;
}
let netDevTab = "ov";
function openNetDev(mac, keep) {
  const s = curSite(); if (!s) return; const d = s.devices.find((x) => x.mac === mac); if (!d) return;
  netDev = mac; const cs = (s.clients || []).filter((c) => c.via === d.name), isSw = d.type === "switch";
  if (!keep) { netDevTab = "ov"; if (!netPortKeep) netSelPort = ""; } netPortKeep = false;
  const up = (() => { let on = 0, all = 0; Object.entries(omHist.days || {}).forEach(([k, v]) => { if (k.endsWith("|" + d.mac)) { on += v[0]; all += v[1]; } }); return all ? ((on / all) * 100).toFixed(2) + "%" : "—"; })();
  const evs = (omHist.events || []).filter((e) => e.dev === d.name);
  const par = s.devices.find((x) => (x.ports || []).some((q) => q.peer === d.name && String(q.port) === String(d.upPort)));
  const evHtml = (list) => list.length ? list.map((e) => `<div class="ev"><span class="fine">${new Date(e.at).toLocaleDateString() === new Date().toLocaleDateString() ? "วันนี้ " + hhmm(e.at) : new Date(e.at).toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hhmm(e.at)}</span><span class="d" style="background:${e.kind === "down" || e.kind === "netdown" ? "var(--bad)" : e.kind === "slow" ? "var(--warn)" : e.kind === "new" ? "var(--acc)" : "var(--ok)"}"></span><span><b>${({ down: "หลุด", up: "กลับมาออนไลน์", slow: "ลิงก์ช้าลง", fast: "ลิงก์เร็วขึ้น", new: "เข้าวงครั้งแรก" })[e.kind] || e.kind}</b>${e.kind === "up" && e.note ? ` · หลุดไป ${Math.max(1, Math.round(+e.note / 60))} นาที` : e.note && e.kind !== "up" ? ` · ${esc(e.note)}` : ""}</span></div>`).join("") : `<div class="dempty">${ic("check")}<span>ยังไม่มีเหตุการณ์</span></div>`;
  const chart = netTr && netTr.slots ? lineChart([{ n: d.name, c: "#3b6cff", area: 1, v: netTr.slots.map((x) => (x.dev && x.dev[d.mac] != null ? (x.dev[d.mac] * 8) / 1e6 : null)), fmt: (v) => v.toFixed(1) + " Mbps" }], { w: isSw ? 1100 : 640, h: isSw ? 220 : 200 }) : `<p class="fine" style="padding:16px">กำลังโหลด…</p>`;
  const clRows = cs.map((c) => `<div class="kdr clk" data-ncl="${esc(c.mac)}"><span class="apic">${ic(c.wifi ? "wifi" : "lan")}</span><span><b>${esc(c.name)}</b><small>${esc(c.ip || c.mac)}${c.wifi ? ` · ${c.rssi} dBm` : c.port ? ` · พอร์ต ${c.port}` : ""} · ↓${fmtBytes(c.down)}${c.dRate ? ` · ตอนนี้ ${fmtRate(c.dRate)}` : ""}</small></span><span></span><span class="go">${ic("chevr")}</span></div>`).join("") || `<div class="dempty">${ic("user")}<span>ไม่มีเครื่องต่ออยู่</span></div>`;
  const tabs = [["ov", "ภาพรวม"], ...(isSw ? [["ports", `พอร์ต ${(d.ports || []).filter((p) => p.up).length}/${(d.ports || []).length}`]] : [["radio", "วิทยุ Wi-Fi"]]), ["cl", `เครื่องที่ต่อ ${cs.length}`], ["tr", "ทราฟฟิก"], ["ev", `เหตุการณ์ ${evs.length}`]];
  let body = "";
  if (netDevTab === "ov") body = `<div class="npg-g2"><section class="pcard"><div class="pc-h"><h3>${isSw ? "หน้าตา Switch" : "ทราฟฟิก"}</h3><span class="fine">${isSw ? "กดพอร์ตเพื่อดูรายละเอียด" : netRange === "7" ? "7 วัน" : "24 ชม."}</span></div>${isSw ? swPanel(d) + portInfo(s, d) : `<div class="lcw">${chart}</div>`}</section><section class="pcard"><div class="pc-h"><h3>เหตุการณ์ล่าสุด</h3></div><div class="tl npg-ev">${evHtml(evs.slice(0, 5))}</div></section></div>${isSw ? `<section class="pcard"><div class="pc-h"><h3>ทราฟฟิก</h3><span class="fine">${netRange === "7" ? "7 วัน" : "24 ชม."} · ชี้เพื่อดูค่า</span>${rangeSeg()}</div><div class="lcw">${chart}</div></section>` : ""}`;
  if (netDevTab === "ports") body = `<section class="pcard">${swPanel(d)}${portInfo(s, d)}<div class="kdl npg-list">${(d.ports || []).map((p) => `<div class="kdr clk" data-nport="${esc(d.mac)}|${p.port}"><span class="apic mono">${p.port}</span><span><b>${p.peer ? esc(p.peer) : p.up ? "ต่ออยู่ (ไม่รู้ชื่อ)" : '<span class="fine">ว่าง</span>'}</b><small>${p.up ? `${spdTxt(p.speed)}${p.poe ? ` · PoE ${p.poe.toFixed(1)} W` : ""} · ส่ง ${fmtRate(p.txRate)} · รับ ${fmtRate(p.rxRate)}` : "ไม่ได้เสียบสาย"}</small></span><span class="wchip ${p.up ? (p.speed >= 1000 ? "ok" : "mid") : ""}">${p.up ? (p.speed >= 1000 ? "ปกติ" : "ช้า") : "ว่าง"}</span><span class="go">${ic("chevr")}</span></div>`).join("")}</div></section>`;
  if (netDevTab === "radio") body = `<section class="pcard"><div class="kdl npg-list">${(d.radios || []).map((r) => `<div class="kdr"><span class="apic">${ic("wifi")}</span><span><b>${esc(r.band)} · ช่อง ${r.ch}</b><small>${r.width ? esc(r.width) + " · " : ""}${r.power ? r.power + " dBm · " : ""}${r.on ? "เปิดอยู่" : "ปิด"}</small></span><span class="wchip ${r.on ? "ok" : ""}">${r.on ? "เปิด" : "ปิด"}</span><span></span></div>`).join("") || `<div class="dempty">${ic("wifi")}<span>${d.online ? "ไม่มีข้อมูลวิทยุ" : "อุปกรณ์หลุดอยู่"}</span></div>`}</div></section>`;
  if (netDevTab === "cl") body = `<section class="pcard"><div class="kdl npg-list">${clRows}</div></section>`;
  if (netDevTab === "tr") body = `<section class="pcard"><div class="pc-h"><h3>ทราฟฟิก</h3><span class="fine">ชี้เพื่อดูค่า</span>${rangeSeg()}</div><div class="lcw">${chart}</div></section>`;
  if (netDevTab === "ev") body = `<section class="pcard"><div class="tl npg-ev">${evHtml(evs)}</div></section>`;
  netDrawer(`<div class="ndh npg-hero"><span class="apic">${ic(d.type === "ap" ? "wifi" : "lan")}</span><div><b>${esc(d.name)}</b><small>${esc(d.model)} · ${esc(d.ip)} · <span class="mono">${esc(d.mac)}</span> · เฟิร์มแวร์ ${esc(d.fw || "—")}${d.upgrade ? " (มีใหม่)" : " ✓"}</small><span class="wchip ${d.online ? "ok" : "bad"} hchip">${d.online ? `ออนไลน์ ${esc(d.uptime || "")}` : `หลุด${d.lastSeen ? " ตั้งแต่ " + hhmm(d.lastSeen) : ""}`}</span></div>
    <div class="hacts"><button type="button" class="hbtn" data-nrefresh>${ic("refresh")}ดึงข้อมูลใหม่</button><button type="button" class="hbtn pri" data-nomada>เปิดใน Omada ${ic("ext")}</button></div>
    <div class="hstats"><div><span>เครื่องที่ต่อ</span><b>${cs.length}</b></div><div><span>CPU</span><b>${d.online ? d.cpu + "%" : "—"}</b></div><div><span>RAM</span><b>${d.online ? d.mem + "%" : "—"}</b></div><div><span>ไฟ PoE</span><b>${d.poeW ? d.poeW.toFixed(1) + " W" : "—"}</b></div><div><span>Uptime 30 วัน</span><b>${up}</b></div><div><span>ต่อขึ้นไปที่</span><b class="sm">${par ? `<a href="#" data-ndev="${esc(par.mac)}">${esc(par.name)}</a> · ` : ""}${d.upPort ? "พอร์ต " + esc(d.upPort) : "—"}${d.upOwn ? " ↔ " + esc(d.upOwn) : ""}${d.upSpeed ? " · " + spdTxt(d.upSpeed) : ""}</b></div></div></div>
    <div class="npg-tabs">${tabs.map(([k, l]) => `<button type="button" data-ndtab="${k}" class="${netDevTab === k ? "on" : ""}">${l}</button>`).join("")}<span class="ink"></span></div>
    <div class="npg-tp">${body}</div>`, "dev:" + mac, () => openNetDev(mac, true));
  requestAnimationFrame(npgInk);
}
function npgInk() { const t = document.querySelector("#ndet .npg-tabs"); if (!t) return; const on = t.querySelector(".on"), i = t.querySelector(".ink"); if (on && i) { i.style.left = on.offsetLeft + "px"; i.style.width = on.offsetWidth + "px"; } }
function netClick(e) {
  const ptb = e.target.closest("[data-nptab]"); if (ptb) { netPTab = ptb.dataset.nptab; const sc = curSite(); if (sc) netPaintPanel(); const np = $("#npan"); if (np && ptb.closest("#nstat")) np.scrollIntoView({ behavior: "smooth", block: "nearest" }); return; }
  const jp = e.target.closest("[data-njump]"); if (jp) { const t2 = jp.dataset.njump === "clients" ? $(".nuseth") : $(".nuse"); if (t2) t2.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  if (e.target.closest("[data-nempty]")) { netShowEmpty = !netShowEmpty; return netPaintPanel(); }
  if (e.target.closest("[data-nx]")) { netSel = ""; return netPaintPanel(); }
  { const nd = e.target.closest("[data-ndev],[data-netdev]"); if (nd && $("#npan")) { e.preventDefault(); const m = nd.dataset.ndev || nd.dataset.netdev; if (netSel !== "dev:" + m) netSelPort = ""; netSel = "dev:" + m; netPaintPanel(); netPanVis(); return; } }
  { const cl = e.target.closest("[data-ncl]"); if (cl && $("#npan")) { e.preventDefault(); netSel = "cl:" + cl.dataset.ncl; netPaintPanel(); netPanVis(); return; } }
  { const pt = e.target.closest("[data-nport]"); if (pt && $("#npan")) { const [m, n] = pt.dataset.nport.split("|"); if (netSel !== "dev:" + m) { netSel = "dev:" + m; netSelPort = n; } else netSelPort = netSelPort === n ? "" : n; return netPaintPanel(); } }
  const tw = e.target.closest("[data-ntw]"); if (tw) { e.stopPropagation(); const m = tw.dataset.ntw; netOpen[m] = !netOpen[m]; lsSet("rd.netopen", JSON.stringify(netOpen)); return netDrawList(); }
  const ns = e.target.closest("[data-nsel]"); if (ns) return netSelect(ns.dataset.nsel);
  const nf = e.target.closest("[data-nflt]"); if (nf) { netFlt = nf.dataset.nflt; lsSet("rd.netflt", netFlt); $$("#netBody [data-nflt]").forEach((b) => b.classList.toggle("on", b === nf)); netDrawList(); return; }
  const ng = e.target.closest("[data-ngo]"); if (ng) { const el = $("#netWatch"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
  const nk = e.target.closest("[data-nk]"); if (nk) { const k = nk.dataset.nk;
    if (k === "health") { netFlt = "all"; netShowOv(); } else if (k === "issue") netFlt = netFlt === "issue" ? "all" : "issue"; else if (k === "cli") netFlt = netFlt === "cl" ? "all" : "cl"; else if (k === "dev") { netFlt = "all"; openKpi("dev"); } else openKpi(k);
    lsSet("rd.netflt", netFlt); $$("#netBody [data-nflt]").forEach((b) => b.classList.toggle("on", b.dataset.nflt === netFlt)); netDrawList(); return; }
  const bk = e.target.closest("[data-npback]"); if (bk) { e.preventDefault(); return netBack(+bk.dataset.npback); }
  const dt = e.target.closest("[data-ndtab]"); if (dt) { netDevTab = dt.dataset.ndtab; openNetDev(netDev, true); const tp = $("#ndet .npg-tp"); if (tp) tp.classList.add("tpin"); return; }
  if (e.target.closest("[data-nrefresh]")) { const b = $("#netReload"); b && b.click(); return; }
  if (e.target.closest("[data-nomada]")) return api("/api/open", { what: "omada" }).catch((x) => toast(x.message, true));
  const t0 = e.target.closest("[data-ntab]"); if (t0) { e.preventDefault(); netTab = t0.dataset.ntab; lsSet("rd.nettab", netTab); const sc = curSite(), d = $("#netBody details.nmore"); if (d && !d.open) d.open = true; const tb = $("#netBody .ntbody"); if (tb && sc) { tb.innerHTML = netTabBody(sc); $$("#netBody .ntabs [data-ntab]").forEach((x) => x.classList.toggle("on", x.dataset.ntab === netTab)); tb.scrollIntoView({ block: "nearest", behavior: "smooth" }); } return; }
  const cf = e.target.closest("[data-cf]"); if (cf) { lsSet("rd.netcf", cf.dataset.cf); renderNet(); return; }
  const pt = e.target.closest("[data-nport]"); if (pt) { const [m, n] = pt.dataset.nport.split("|"); return openNetPort(m, n); }
  const cl = e.target.closest("[data-ncl]"); if (cl) { e.preventDefault(); return openNetClient(cl.dataset.ncl); }
  const nd = e.target.closest("[data-ndev],[data-netdev]"); if (nd) { e.preventDefault(); return openNetDev(nd.dataset.ndev || nd.dataset.netdev); }
  const hl = e.target.closest("[data-nhealth]"); if (hl) return openNetHealth();
  const kp = e.target.closest("[data-nkpi]"); if (kp) return openKpi(kp.dataset.nkpi);
  const rg = e.target.closest("[data-nrange]"); if (rg) { netRange = rg.dataset.nrange; lsSet("rd.netrange", netRange); return loadNetTrend(true).then(() => { const sc = curSite(); if (!sc) return; if ($("#nwan")) $("#nwan").innerHTML = netWanHtml(); if ($("#nkp")) $("#nkp").innerHTML = netKpiHtml(sc); const w = $("#netWatch"); if (w) w.innerHTML = watchCard(sc); netPaintPanel(); }); }
  const cg = e.target.closest("[data-nclose-go]"); if (cg) { netCloseAll(); const el = $("#ndet .ovtop"); if (el) el.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
  const ni = e.target.closest("[data-ninfo]"); if (ni) { netCloseAll(); return openInfo(ni.dataset.ninfo); }
  const g = e.target.closest("[data-go]"); if (g) return connect(g.dataset.go, g.dataset.name);
}
$("#netBody").addEventListener("click", netClick);
// ค้นหาทั้งเครือข่าย (อุปกรณ์ + เครื่องที่ต่อ ทุกไซต์)
if ($("#netFind")) $("#netFind").addEventListener("input", () => {
  const q = $("#netFind").value.trim().toLowerCase(), box = $("#netFindRes");
  if (!q) { box.hidden = true; return; }
  const res = [];
  omSites().forEach((s) => { s.devices.forEach((d) => { if ([d.name, d.ip, d.mac, d.model].join(" ").toLowerCase().includes(q)) res.push({ s, k: "d", m: d.mac, n: d.name, sub: d.ip, ic: d.type === "ap" ? "wifi" : "lan" }); });
    (s.clients || []).forEach((c) => { if ([c.name, c.ip, c.mac, c.via, c.ssid].join(" ").toLowerCase().includes(q)) res.push({ s, k: "c", m: c.mac, n: c.name, sub: c.ip || c.via, ic: "user" }); }); });
  box.hidden = false;
  box.innerHTML = res.slice(0, 30).map((r, i) => `<div data-fr="${i}">${ic(r.ic)}<b>${esc(r.n)}</b><small>${esc(r.sub || "")} · ${esc(r.s.name)}</small></div>`).join("") || `<div class="fine">ไม่พบ</div>`;
  box.onclick = (e) => { const it = e.target.closest("[data-fr]"); if (!it) return; const r = res[+it.dataset.fr]; box.hidden = true; $("#netFind").value = ""; if (netSite !== r.s.id) { netSite = r.s.id; lsSet("rd.netsite", netSite); renderNet(); } r.k === "d" ? openNetDev(r.m) : openNetClient(r.m); };
});
document.addEventListener("click", (e) => { if (!e.target.closest(".nfind") && $("#netFindRes")) $("#netFindRes").hidden = true; });

$("#netBody").addEventListener("input", (e) => { if (e.target.id === "netQ") { lsSet("rd.netq", e.target.value); const pos = e.target.selectionStart; renderNet(); const q = $("#netQ"); q.focus(); q.setSelectionRange(pos, pos); } });
$("#netBody").addEventListener("change", async (e) => { const n = e.target.closest("[data-nn]"); if (!n) return; const v = Object.fromEntries($$("#netBody [data-nn]").map((x) => [x.dataset.nn, x.checked])); try { om = await api("/api/omada", { notify: v }); } catch (x) { toast(x.message, true); } });
$("#netSites").addEventListener("click", async (e) => { const b = e.target.closest("[data-netsite]"); if (!b) return; netAnimated = false; netSite = b.dataset.netsite; lsSet("rd.netsite", netSite); netDev = ""; await loadOmHist(); renderNet(); });
function rjReport() {
  const s = rjSites().find((x) => String(x.id) === rjSite); if (!s) return;
  const ds = s.devices, iss = rjIssues(s), w = window.open("", "_blank"); if (!w) return toast("เปิดหน้าต่างรายงานไม่ได้", true);
  const cnt = {}; s.clients.forEach((c) => { cnt[c.devSn] = (cnt[c.devSn] || 0) + 1; });
  w.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>รายงานเครือข่าย ${esc(s.name.trim())}</title><style>body{font:14px system-ui,sans-serif;margin:32px;color:#0f172a}h1{margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #e4e9f1;padding:6px 10px;text-align:left}th{background:#f5f7fb}.f{color:#64748b;font-size:12px}.bad{color:#b91c1c}</style>
    <h1>รายงานเครือข่าย · ${esc(s.name.trim())}</h1><div class="f">Ruijie Cloud · สร้างจาก RemoteDesk ${new Date().toLocaleString("th-TH")}</div>
    <h3>สรุป</h3><p>อุปกรณ์ ${ds.length} ตัว (ออนไลน์ ${ds.filter((d) => d.online).length}) · เครื่องที่ต่ออยู่ตอนนี้ ${s.clients.length} (Wi-Fi ${s.clients.filter((c) => c.wifi).length}) · ${WAN_T(ds)}</p>
    <h3>ต้องดูแล</h3><table><tr><th>เรื่อง</th><th>รายละเอียด</th></tr>${iss.map((i) => `<tr><td>${esc(i.t)}</td><td>${esc(i.h)}</td></tr>`).join("") || `<tr><td colspan="2">ไม่มี</td></tr>`}</table>
    <h3>อุปกรณ์</h3><table><tr><th>ชื่อ</th><th>ประเภท</th><th>รุ่น</th><th>IP</th><th>SN</th><th>เฟิร์มแวร์</th><th>เครื่องที่ต่อ</th><th>สถานะ</th></tr>${ds.map((d) => `<tr><td>${esc(d.name)}</td><td>${rjTypeL[d.type] || esc(d.type)}</td><td>${esc(d.model)}</td><td>${esc(d.ip || "")}</td><td>${esc(d.sn)}</td><td>${esc(d.fw || "")}</td><td>${d.online ? cnt[d.sn] || 0 : "—"}</td><td class="${d.online ? "" : "bad"}">${d.online ? "ออนไลน์" : "หลุด" + (d.lastSeen ? " ตั้งแต่ " + new Date(d.lastSeen).toLocaleString("th-TH") : "")}</td></tr>`).join("")}</table>
    <h3>เครื่องที่ต่ออยู่</h3><table><tr><th>เครื่อง</th><th>IP</th><th>MAC</th><th>ต่อกับ</th><th>สัญญาณ</th></tr>${s.clients.map((c) => `<tr><td>${esc(c.name)}</td><td>${esc(c.ip || "")}</td><td>${esc(c.mac)}</td><td>${esc(c.devName || c.devSn || "")}</td><td>${c.wifi ? (c.rssi ? c.rssi + " dBm" : "—") : "สาย"}</td></tr>`).join("") || `<tr><td colspan="5">ไม่มี</td></tr>`}</table>
    <script>setTimeout(()=>print(),300)<\/script>`);
  w.document.close();
}
const WAN_T = (ds) => { const w = (ds.find((d) => d.wanIp) || {}).wanIp; return w ? "WAN " + esc(w) : ""; };
$("#netReport").addEventListener("click", () => {
  if (netBrand === "rj" && rj && rj.appid) return rjReport();
  const s = omSites().find((x) => x.id === netSite); if (!s) return;
  const mon = new Date().toLocaleDateString("th-TH", { month: "long", year: "numeric" });
  const up = (d) => { let on = 0, all = 0; Object.entries(omHist.days || {}).forEach(([k, v]) => { if (k.endsWith("|" + d.mac)) { on += v[0]; all += v[1]; } }); return all ? ((on / all) * 100).toFixed(2) + "%" : "—"; };
  const ev = (omHist.events || []).filter((e) => e.site === s.name);
  const w = window.open("", "_blank"); if (!w) return toast("เปิดหน้าต่างรายงานไม่ได้", true);
  w.document.write(`<!doctype html><html lang="th"><meta charset="utf-8"><title>รายงานเครือข่าย ${esc(s.name)}</title><style>body{font:14px system-ui,sans-serif;margin:32px;color:#0f172a}h1{margin:0 0 4px}table{border-collapse:collapse;width:100%;margin:12px 0}td,th{border:1px solid #e4e9f1;padding:6px 10px;text-align:left}th{background:#f5f7fb}.f{color:#64748b;font-size:12px}</style>
    <h1>รายงานเครือข่าย · ${esc(s.name)}</h1><div class="f">${mon} · สร้างจาก RemoteDesk ${new Date().toLocaleString("th-TH")}</div>
    <h3>สรุป</h3><p>อุปกรณ์ ${s.devices.length} ตัว (ออนไลน์ ${s.devices.filter((d) => d.online).length}) · เครื่องที่ต่ออยู่ตอนนี้ ${(s.clients || []).length} · หลุดใน 7 วัน ${ev.filter((e) => e.kind === "down").length} ครั้ง</p>
    <h3>Uptime 30 วัน</h3><table><tr><th>อุปกรณ์</th><th>รุ่น</th><th>IP</th><th>Uptime</th><th>เฟิร์มแวร์</th></tr>${s.devices.map((d) => `<tr><td>${esc(d.name)}</td><td>${esc(d.model)}</td><td>${esc(d.ip)}</td><td>${up(d)}</td><td>${esc(d.fw || "")}${d.upgrade ? " (มีใหม่)" : ""}</td></tr>`).join("")}</table>
    <h3>เหตุการณ์ 7 วัน</h3><table><tr><th>เวลา</th><th>อุปกรณ์</th><th>เหตุการณ์</th></tr>${ev.map((e) => `<tr><td>${new Date(e.at).toLocaleString("th-TH")}</td><td>${esc(e.dev)}</td><td>${({ down: "หลุด", up: "กลับมา", slow: "ลิงก์ช้าลง", fast: "ลิงก์เร็วขึ้น", new: "เครื่องใหม่" })[e.kind] || e.kind}</td></tr>`).join("") || `<tr><td colspan="3">ไม่มี</td></tr>`}</table>
    <script>setTimeout(()=>print(),300)<\/script>`);
  w.document.close();
});

// ---------- รวมเครื่องซ้ำ ----------
function mergeBanner() {
  const box = $("#mgBanner"); if (!box) return;
  let seen = {}; try { seen = JSON.parse(localStorage.getItem("rd.mgseen") || "{}"); } catch {}
  const fresh = peers.filter((p) => (p.old || []).some((o) => !seen[o.ip]));
  if (!fresh.length) { box.hidden = true; return; }
  const n = fresh.reduce((a, p) => a + p.old.filter((o) => !seen[o.ip]).length, 0);
  box.hidden = false;
  box.innerHTML = `${ic("check")}<span><b>${t("mg_ban", fresh.length)}</b> · ${esc(fresh.map(disp).join(", "))} ${t("mg_ban2", n)}</span><span class="sp"></span><a href="#" data-open="ts-admin">${t("mg_del")} ›</a><button class="ic" type="button" id="mgClose" aria-label="close">${ic("x")}</button>`;
  $("#mgClose").onclick = () => { peers.forEach((p) => (p.old || []).forEach((o) => (seen[o.ip] = 1))); try { localStorage.setItem("rd.mgseen", JSON.stringify(seen)); } catch {} box.hidden = true; };
  box.querySelector("[data-open]").onclick = (e) => { e.preventDefault(); api("/api/open", { what: "ts-admin" }).catch((x) => toast(x.message, true)); };
}
document.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-split]"); if (!b) return;
  e.stopPropagation();
  if (b.dataset.arm !== "1") { b.dataset.arm = "1"; b.textContent = t("mg_split2"); return; }
  try { await api("/api/merge", { ip: b.dataset.split, split: true }); toast(t("mg_split_ok")); await loadPeers(); await loadInv(); } catch (x) { toast(x.message, true); }
}, true);

// ---------- ปุ่มลัดตอนรีโมท ----------
const goMenu = document.createElement("div");
goMenu.className = "menu gomenu"; goMenu.hidden = true; goMenu.setAttribute("role", "menu"); document.body.appendChild(goMenu);
if ("showPopover" in goMenu) goMenu.popover = "manual"; // อยู่ชั้นบนสุด แม้เปิดจากในหน้าต่าง dialog
let goIp = "";
function openGoMenu(btn) {
  goIp = btn.dataset.gomenu; const p = peerBy(goIp); if (!p) return;
  const d = inv[goIp] || {}, on = p.online;
  goMenu.innerHTML = `<div class="gm-h"><b>${esc(disp(p))}</b><small>${esc(goIp)}</small></div>
    <button type="button" role="menuitem" data-gm="go" ${on ? "" : "disabled"}>${ic("monitor")}<span>${t("go_screen")}</span></button>
    <button type="button" role="menuitem" data-gm="file" ${on ? "" : "disabled"}>${ic("upload")}<span>${t("go_file")}</span></button><hr>
    <button type="button" role="menuitem" data-gm="ip">${ic("copy")}<span>${t("go_cp_ip")}</span></button>
    <button type="button" role="menuitem" data-gm="id" ${d.rdid ? "" : "disabled"} title="${d.rdid ? "" : esc(t("go_noid"))}">${ic("copy")}<span>${t("go_cp_id")}</span>${d.rdid ? `<small class="gm-v">${esc(d.rdid)}</small>` : ""}</button><hr>
    <button type="button" role="menuitem" data-gm="ping">${ic("pulse")}<span>${t("go_ping")}</span></button>${p.os === "windows" ? `<hr>
    <button type="button" role="menuitem" data-gm="script">${ic("term")}<span>${t("sc_title")}</span></button>` : ""}`;
  goMenu.hidden = false;
  if (goMenu.popover) { try { goMenu.hidePopover(); } catch {} try { goMenu.showPopover(); } catch {} }
  const r = btn.getBoundingClientRect(), w = goMenu.offsetWidth, h = goMenu.offsetHeight;
  goMenu.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + "px";
  goMenu.style.top = (r.bottom + 6 + h > innerHeight ? Math.max(8, r.top - h - 6) : r.bottom + 6) + "px";
}
document.addEventListener("click", (e) => {
  const c = e.target.closest("[data-gomenu]");
  if (c) { e.stopPropagation(); e.preventDefault(); if (!goMenu.hidden && goIp === c.dataset.gomenu) { goMenu.hidden = true; return; } openGoMenu(c); return; }
  if (!goMenu.hidden && !goMenu.contains(e.target)) goMenu.hidden = true;
}, true);
goMenu.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-gm]"); if (!b || b.disabled) return;
  const p = peerBy(goIp), d = inv[goIp] || {}; goMenu.hidden = true; if (!p) return;
  const cp = (v, k) => navigator.clipboard.writeText(v).then(() => toast(t(k, v))).catch(() => toast(v));
  switch (b.dataset.gm) {
    case "go": return connect(p.ip, disp(p));
    case "script": return scOpen([p.ip]);
    case "file": return connect(p.ip, disp(p), "file");
    case "ip": return cp(p.ip, "go_cp_ip_ok");
    case "id": return cp(d.rdid, "go_cp_id_ok");
    case "ping": {
      toast(t("go_pinging", disp(p)));
      try { const r = await api("/api/pingpeer", { ip: p.ip }); toast(r.ok ? t("go_ping_ok", disp(p), r.ms != null ? r.ms : "?") : t("go_ping_bad", disp(p)), !r.ok); }
      catch (x) { toast(x.message, true); }
    }
  }
});
addEventListener("resize", () => (goMenu.hidden = true)); addEventListener("scroll", () => (goMenu.hidden = true), true);

// ต่อเครื่องล่าสุด (จากประวัติรีโมท ซึ่งซิงก์ทุกเครื่อง)
let lastGo = null;
async function loadLast() {
  try {
    const h = await api("/api/history"); const e = (h || []).find((x) => x.via === "vpn" && x.target);
    const b = $("#lastBtn"); lastGo = e || null; b.hidden = !e; if (!e) return;
    const p = peerBy(e.target);
    $("#lastName").textContent = p ? disp(p) : (e.name || e.target); $("#lastAgo").textContent = ago(e.at);
    b.title = t("go_last_tip"); b.disabled = !!(p && !p.online);
  } catch {}
}
$("#lastBtn").addEventListener("click", () => { if (lastGo) { const p = peerBy(lastGo.target); connect(lastGo.target, p ? disp(p) : lastGo.name); } });
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && e.key.toLowerCase() === "r" && lastGo && !$("#authGate").offsetParent) {
    e.preventDefault(); $("#lastBtn").click();
  }
});

// ---------- events ----------
$$("[data-lang]").forEach((b) => b.addEventListener("click", () => { lang = b.dataset.lang; applyLang(); api("/api/lang", { lang }).catch(() => {}); }));
$$("[data-qr]").forEach((b) => b.addEventListener("click", () => { qrMode = b.dataset.qr; $$("[data-qr]").forEach((x) => x.classList.toggle("on", x === b)); render(); }));
$$("[data-copy]").forEach((b) => b.addEventListener("click", () => {
  const id = b.dataset.copy; const v = id === "vPw" ? S && S.password : $("#" + id).textContent;
  if (v && v !== "—") navigator.clipboard.writeText(v).then(() => toast(t("copied")));
}));
$("#pwEye").addEventListener("click", () => { showPw = !showPw; render(); });
async function setPw(pw) {
  try { const r = await api("/api/password", { password: pw }); S.password = r.password; showPw = true; render(); toast(t("pw_set")); }
  catch (e) { toast(e.message, true); }
}
$("#pwNew").addEventListener("click", () => setPw(""));
$("#pwEdit").addEventListener("click", () => { const v = prompt(t("pw_ask")); if (v) setPw(v); });

async function setVPN(on) {
  const sw = $("#vpnSw"); sw.disabled = true;
  try { const r = await api("/api/vpn", { on }); if (r.loginURL) toast(t("login_opened")); }
  catch (e) { toast(e.message, true); }
  sw.disabled = false; setTimeout(refresh, 800); setTimeout(loadPeers, 1500);
}
$("#vpnSw").addEventListener("change", (e) => setVPN(e.target.checked));
$("#selfHint").addEventListener("click", (e) => {
  const f = e.target.closest("[data-fix]"); if (!f) return;
  if (f.dataset.fix === "vpn") setVPN(true); else api("/api/open", { what: f.dataset.fix }).catch(() => {});
});

$("#peerList").addEventListener("click", (e) => {
  if (e.target.closest("[data-pick],[data-pickall],[data-gset],td.ck")) return; // ติ๊กเลือก / เปลี่ยนกลุ่ม ไม่ต้องเปิดข้อมูลเครื่อง
  const h = e.target.closest("[data-grp]");
  if (h) { const k = h.dataset.grp; closed.has(k) ? closed.delete(k) : closed.add(k); try { localStorage.setItem("rd.closed", JSON.stringify([...closed])); } catch {} return renderPeers(); }
  const pg = e.target.closest("[data-ping]");
  if (pg) return pingOne(pg.dataset.ping);
  const ed = e.target.closest("[data-edit]");
  if (ed) return openEdit(ed.dataset.edit);
  const g = e.target.closest("[data-go]"); if (g) return connect(g.dataset.go, g.dataset.name);
  const f = e.target.closest("[data-file]");
  if (f) { sendPeer = f.dataset.file; $("#sendTo").textContent = f.dataset.name; $("#fileInput").value = ""; $("#fileNames").textContent = ""; $("#sendDlg").showModal(); return; }
  const so = e.target.closest("[data-sort]");
  if (so) { const k = so.dataset.sort; tSort = { k, d: tSort.k === k ? -tSort.d : 1 }; lsSet("rd.tsort", tSort); return renderPeers(); }
  const tr = e.target.closest("tr[data-row]");
  if (tr && !e.target.closest("button")) return openInfo(tr.dataset.row);
  const inf = e.target.closest("[data-info]");
  if (inf) return openInfo(inf.dataset.info);
  const card = e.target.closest(".peer[data-ip]");
  if (card && !e.target.closest("button,a,input")) openInfo(card.dataset.ip);
});

// ---------- ข้อมูลเครื่อง ----------
let infoIp = null;
let infoTab = "ov", infoHist = [];
const osName = (o) => ({ windows: "Windows", macOS: "macOS", linux: "Linux", iOS: "iOS", android: "Android" })[o] || o || "—";
const winShort = (d) => d && d.os ? `${String(d.os).replace(/^Microsoft\s+/, "").replace(/^Windows/, "Win")}${d.displayVersion ? " " + d.displayVersion : ""}` : "";
const kv = (k, v, o = {}) => v || v === 0 ? `<div class="kv-row"><span>${k}</span>${o.mono ? `<code>${esc(v)}</code>` : `<b>${o.html ? v : esc(v)}</b>`}${o.copy ? `<button class="ic" type="button" data-copyv="${esc(v)}" aria-label="copy">${ic("copy")}</button>` : "<span></span>"}</div>` : "";
const modelOf = (d) => { const m = String(d.model || ""), b = String(d.manufacturer || ""); return m.toLowerCase().startsWith(b.toLowerCase()) ? m : [b, m].filter(Boolean).join(" "); };
const daysAgo = (iso) => Math.floor((Date.now() - new Date(iso)) / DAY);

async function openInfo(ip) {
  markSeen(ip);
  const p = peers.find((x) => x.ip === ip); if (!p) return;
  if (infoIp !== ip) infoTab = "ov";
  infoIp = ip;
  $("#pushRes").hidden = true;
  renderInfo();
  if (!$("#infoDlg").open) $("#infoDlg").showModal();
  if (infoIp !== ip || !rpList.length) rpForm = null;
  try { { const set = new Set(ipsOf(ip)); infoHist = (await api("/api/history")).filter((h) => set.has(h.target)); } } catch { infoHist = []; }
  await loadRepairs(ip);
  await loadInv();
  if (infoIp === ip) renderInfo();
}
let ihWarnAll = false;
document.addEventListener("click", (e) => { if (e.target.closest("#ihWarnMore")) { ihWarnAll = !ihWarnAll; renderInfo(); } });
function renderInfo() {
  const p = peers.find((x) => x.ip === infoIp); if (!p) return;
  const d = inv[p.ip], l = labels[p.ip] || {}, path = l.groupId ? pathOf(l.groupId) : [];
  $("#ihOs").textContent = osLabel(p.os);
  $("#infoTitle").textContent = disp(p);
  $("#ihSub").textContent = [disp(p) !== p.name ? p.name : "", path.map((x) => x.name).join(" / ") || t("ungrouped")].filter(Boolean).join(" · ");
  $("#ihSt").className = "ih-st " + (p.online ? "on" : "");
  $("#ihSt").textContent = p.online ? t("online") : (p.lastSeen ? `${t("offline")} · ${ago(p.lastSeen)}` : t("offline"));
  const ws = warnsOf(p);
  $("#ihWarn").hidden = !ws.length;
  const wAll = ihWarnAll || ws.length <= 3;
  $("#ihWarn").innerHTML = (wAll ? ws : ws.slice(0, 3)).map((x) => `<span class="wchip ${x.lv}">${esc(x.k)}</span>`).join("") + (ws.length > 3 ? `<button type="button" class="wchip more" id="ihWarnMore" aria-expanded="${wAll}">${wAll ? t("w_less") : t("w_more", ws.length - 3)}</button>` : "");
  const fact = (k, v, mono) => `<div class="fact"><span>${k}</span>${v ? `<b class="${mono ? "mono" : ""}">${esc(v)}</b>` : `<b class="na">—</b>`}</div>`;
  $("#ihFacts").innerHTML = fact(t("f_vpn"), p.ip, true) + fact(t("s_user"), d ? (d.user ? String(d.user).split("\\").pop() : t("s_nouser")) : "") + fact(t("s_model"), d ? modelOf(d) : "") + fact("Windows", winShort(d));
  $("#ihHistN").textContent = (infoHist.length + rpList.length) || "";
  $$("#ihTabs [data-tab]").forEach((b) => b.classList.toggle("on", b.dataset.tab === infoTab));
  $("#ihDevN").textContent = devTabN(d);
  $("#infoBody").innerHTML = infoTab === "sys" ? tabSys(p, d) : infoTab === "dev" ? tabDev(p, d) : infoTab === "hist" ? tabHist() : tabOv(p, d, l, path);
  const pb = $("#pushGo");
  pb.hidden = p.os !== "windows"; pb.disabled = !p.online;
  pb.textContent = t(d ? "push_upd" : "push_new"); pb.className = d ? "ghost sm" : "primary sm";
  pb.title = t(p.online ? "push_help" : "push_off");
  $("#infoGo").disabled = !p.online;
}
function tabOv(p, d, l, path) {
  const site = [...path].reverse().find((x) => x.address || x.contact || x.phone) || {};
  const lt = lat[p.ip];
  const link = lt && lt.ok ? `${Math.round(+lt.ms)} ms · ${t(lt.relay ? "relay" : "direct")}` : p.online ? (p.direct ? t("direct") : p.relay ? `${t("relay")} (${p.relay})` : "—") : "";
  return `<div class="cols">
    <section><h3>${t("i_conn")}</h3><div class="kv">
      ${kv(t("i_link"), link)}${kv(t("f_vpn"), p.ip, { mono: 1, copy: 1 })}${kv(t("f_lan"), d && d.lan && d.lan.join(", "), { mono: 1, copy: 1 })}${kv(t("s_host"), d ? d.host : p.name, { mono: 1 })}
    </div></section>
    <section><h3>${t("i_site")}</h3><div class="kv">
      ${kv(t("group"), path.map((x) => x.name).join(" / ") || t("ungrouped"))}${kv(t("g_address"), site.address)}${kv(t("g_contact"), site.contact)}${kv(t("g_phone"), site.phone, { mono: 1, copy: 1 })}
    </div></section></div>
    <section><h3>${t("note_t")}</h3>${l.note ? `<div class="note full">${esc(l.note)}</div>` : `<p class="fine">${t("note_none")}</p>`}</section>
    ${d ? "" : `<p class="fine empty-sys">${t(p.os === "windows" ? "i_sys_none" : "i_sys_na")}</p>`}`;
}
function oldIpsHtml(p) {
  if (!p.old || !p.old.length) return "";
  return `<section class="oldips"><h3>${t("mg_title")}</h3><p class="fine">${t("mg_help")}</p><div class="olist">${p.old.map((o) => `<div class="orow"><span class="mono">${esc(o.ip)}</span><span class="fine">${o.lastSeen ? t("mg_seen", ago(o.lastSeen)) : "—"}</span><span class="fine">${t("mg_cnt", rpCountOf(o.ip), infoHist.filter((h) => h.target === o.ip).length)}</span><button class="ghost sm" type="button" data-split="${esc(o.ip)}">${t("mg_split")}</button></div>`).join("")}</div></section>`;
}
const rpCountOf = (ip) => (rpList || []).filter((r) => r.ip === ip).length;
function tabSys(p, d) { return oldIpsHtml(p) + tabSys0(p, d); }
function tabSys0(p, d) {
  if (!d) return `<div class="empty-state"><b>${t("i_sys_none_t")}</b><p class="fine">${t(p.os === "windows" ? "i_sys_none" : "i_sys_na")}</p></div>`;
  const used = d.diskGB ? Math.round(((d.diskGB - d.diskFreeGB) / d.diskGB) * 100) : 0;
  const disk = d.diskGB ? `<span class="dbar ${used >= 90 ? "bad" : used >= 75 ? "mid" : ""}"><i style="width:${used}%"></i></span>${t("s_disk_v", d.diskFreeGB, d.diskGB)}` : "";
  const boot = d.lastBoot ? `${fmtWhen(d.lastBoot)} (${t("ago_d", daysAgo(d.lastBoot))})` : "";
  return `<div class="cols">
    <section><h3>${t("s_hw")}</h3><div class="kv">
      ${kv(t("s_model"), modelOf(d))}${kv("SN", d.serial, { mono: 1, copy: 1 })}${kv("CPU", d.cpu)}${kv("RAM", d.ramGB ? `${d.ramGB} GB` : "")}${kv(t("s_disk"), disk, { html: 1 })}
    </div></section>
    <section><h3>Windows</h3><div class="kv">
      ${kv(t("s_edition"), String(d.os || "").replace(/^Microsoft\s+/, ""))}${kv(t("s_ver"), d.displayVersion)}${kv("Build", d.build, { mono: 1 })}${kv(t("s_arch"), d.arch)}${kv(t("s_boot"), boot)}
    </div></section></div>
    <section><h3>${t("s_net")}</h3><div class="kv">
      ${kv(t("s_user"), d.user || t("s_nouser"))}${kv(t("s_host"), d.host, { mono: 1 })}${kv(t("f_lan"), (d.lan || []).join(", "), { mono: 1, copy: 1 })}${kv("MAC", (d.mac || []).join(", "), { mono: 1, copy: 1 })}
    </div></section>
    ${secHtml(d)}
    ${puHtml(p, d)}
    <p class="fine">${t("s_upd", d.collected ? fmtWhen(d.collected) : "—")}</p>`;
}
function secHtml(d) {
  if (!d.apps && !d.defender) return "";
  const df = d.defender || {}, others = (d.avs || []).filter((a) => !/defender/i.test(a));
  const av = others.length ? others.join(", ") : df.rt ? "Microsoft Defender ✓" : t("w_av");
  const disks = (d.disks || []).map((k) => `${k.name || "Disk"} (${k.media || "?"}): ${k.health || "?"}`).join(" · ");
  const ch = d.chg || {}, chs = [...(ch.added || []).map((a) => "+ " + a), ...(ch.removed || []).map((a) => "− " + a)];
  return `<section><h3>${t("s_sec")}</h3><div class="kv">
      ${actOf(d) ? ((a) => kv(t("s_actwin"), actTxt(a.win, a.wDays, a.kms)) + kv(t("s_actoff"), (a.office === "ok" || a.office === "no" ? actTxt(a.office, a.oDays, a.okms) : t("acto_" + a.office)) + (a.oName && a.office !== "none" ? ` · ${a.oName}` : "")))(actOf(d)) : ""}
      ${kv(t("s_av"), av)}${kv(t("s_patch"), d.lastPatch ? `${fmtWhen(d.lastPatch).slice(0, 10)} (${t("ago_d", daysAgo(d.lastPatch))})` : "—")}
      ${kv(t("s_disk_h"), disks)}${kv(t("s_err"), d.errors24h != null ? String(d.errors24h) : "")}
      ${crackOf(d).length ? kv(t("w_crack", ""), crackOf(d).join(", ")) : ""}
      ${d.apps ? kv(t("s_apps"), `<button type="button" class="link" data-apps>${t("apps_n", d.apps.length)} ›</button>`, { html: 1 }) : ""}
    </div></section>
    ${chs.length ? `<section><h3>${t("s_chg")} · ${ch.at ? fmtWhen(ch.at).slice(0, 10) : ""}</h3><div class="note full">${esc(chs.join("\n"))}</div></section>` : ""}`;
}
function puHtml(p, d) {
  const pu = arr(d.pupd);
  const sevCls = (x) => /critical|important/i.test(x.sev || "") ? "bad" : "";
  const list = pu.slice(0, 6).map((x) => `<li class="${sevCls(x)}"><span class="mono pu-kb">${esc(x.kb || "—")}</span><span class="pu-ti">${esc(x.title || "")}</span></li>`).join("");
  return `<section><h3>${t("pu_title")}</h3>${pu.length ? `<ul class="pu-list">${list}${pu.length > 6 ? `<li class="pu-more fine">${t("pu_more", pu.length - 6)}</li>` : ""}</ul>
      <div class="line end"><button type="button" class="primary sm" ${p.os === "windows" ? "" : "disabled"} data-puinstall="${esc(p.ip)}">${ic("download")}${t("pu_install")}</button></div>`
    : `<p class="fine">${d.pupd ? t("pu_none") : t("s_upd0") || "—"}</p>`}</section>`;
}
// ---------- อุปกรณ์ที่เชื่อมต่อ + สถานะความพร้อม ----------
const arr = (v) => (Array.isArray(v) ? v : v == null || v === "" ? [] : [v]);
const PNP = { DEL: "Dell", SAM: "Samsung", GSM: "LG", LGD: "LG", ACR: "Acer", AUS: "ASUS", HWP: "HP", LEN: "Lenovo", AOC: "AOC", PHL: "Philips", BNQ: "BenQ", VSC: "ViewSonic", AUO: "AU Optronics", BOE: "BOE", CMN: "Innolux", SHP: "Sharp", HPN: "HP", MSI: "MSI", GBT: "Gigabyte" };
const PR_BAD = ["Offline", "Error", "PaperJam", "PaperOut", "NoToner", "DoorOpen", "NotAvailable", "OutOfMemory", "UserIntervention", "PaperProblem", "ServerUnknown"];
const PR_WARN = ["Paused", "TonerLow", "OutputBinFull", "ManualFeed"];
const isVirtualPr = (x) => /^(PORTPROMPT:|nul:|SHRFAX:|FILE:|XPSPort:|OneNote)/i.test(x.port || "") || /Microsoft (Print to PDF|XPS)|OneNote|Fax/i.test(x.name || "");
function prState(x) {
  const fl = String(x.status || "Normal").split(/,\s*/);
  const b = PR_BAD.find((f) => fl.includes(f)), w = PR_WARN.find((f) => fl.includes(f));
  if (b) return ["bad", t("pr_" + b)];
  if (w) return ["warn", t("pr_" + w)];
  if (fl.includes("PowerSave")) return ["ok", t("pr_PowerSave")];
  return ["ok", t("pr_ready")];
}
const errTxt = (c) => t("dv_err_" + ([1, 10, 22, 28, 31, 43].includes(c) ? c : "x"), c);
function devModel(d, ip) {
  const v = (d && d.dev) || {}, out = [];
  const push = (cat, icn, it) => out.push({ cat, icn, ...it });
  for (const x of arr(v.printers)) {
    const virt = isVirtualPr(x), [k, s] = virt ? ["ok", t("pr_ready")] : prState(x);
    const conn = virt ? t("dv_soft") : x.host ? t("dv_prlan") : /^USB/i.test(x.port || "") ? t("dv_usb_c") : x.type === "Connection" ? t("dv_prshare") : t("dv_port");
    push("printers", "printer", { k, s, sub2: x.jobs > 0 ? t("dv_jobs", x.jobs) : virt ? "" : t("dv_nojobs"), name: x.name, def: x.def, desc: virt ? t("dv_virtual") : [x.driver, x.ver && `v${x.ver}`, x.date && `(${x.date.slice(0, 4)})`].filter(Boolean).join(" · "), v1: x.host || x.port, v2: conn, skip: virt, find: [x.name, x.driver, x.host, x.port] });
  }
  for (const x of arr(v.nets)) {
    const k = !x.up ? "off" : x.wifi && x.signal > 0 && x.signal < 50 ? "warn" : "ok";
    const s = !x.up ? t(x.status === "Disabled" ? "dv_disabled" : x.wifi ? "dv_wifioff" : "dv_unplug") : x.wifi && x.signal > 0 && x.signal < 50 ? t("dv_weak") : t("dv_conn");
    push("nets", x.wifi ? "wifi" : "lan", { k, s, sub2: k === "warn" ? t("dv_weak_h") : "", name: x.name, def: x.up, defTxt: t("dv_inuse"), desc: x.wifi ? (x.ssid ? `Wi-Fi “${x.ssid}”${x.signal ? ` · ${t("dv_sig")} ${x.signal}%` : ""}` : "Wi-Fi") : "LAN", v1: arr(x.ip).join(", ") || "—", v2: x.up ? [x.speed && `${t("dv_link")} ${x.speed}`, arr(x.dns).length && `DNS ${arr(x.dns).join(", ")}`].filter(Boolean).join(" · ") : "", find: [x.name, x.mac, ...arr(x.ip), x.ssid] });
  }
  for (const x of arr(v.drives)) push("drives", "drive", { k: x.ok ? "ok" : "bad", s: t(x.ok ? "dv_reach" : "dv_noreach"), sub2: x.ok ? "" : t("dv_noreach_h"), name: `${x.letter}:`, desc: x.path, v1: x.host, v2: String(x.user || "").split("\\").pop(), find: [x.letter, x.path, x.host] });
  if (v.battery && v.battery.design > 0) {
    const h = Math.min(100, Math.round((v.battery.full / v.battery.design) * 100));
    push("battery", "battery", { k: h >= 80 ? "ok" : h >= 60 ? "warn" : "bad", s: t(h >= 80 ? "bt_good" : h >= 60 ? "bt_wear" : "bt_replace"), health: h, bat: v.battery, name: t("dv_battery"), find: [] });
  }
  for (const x of arr(v.monitors)) {
    const brand = PNP[x.maker] || x.maker || "", nm = x.name ? (brand && !x.name.toLowerCase().includes(brand.toLowerCase()) ? `${brand} ${x.name}` : x.name) : brand || t("dv_monitor");
    push("monitors", "monitor", { k: x.active === false ? "off" : "ok", s: t(x.active === false ? "dv_mon_off" : "dv_conn"), name: nm, desc: [x.internal ? t("dv_internal") : "", x.inch ? t("dv_inch", x.inch) : ""].filter(Boolean).join(" · "), v1: x.serial ? `SN ${x.serial}` : "—", v2: x.year ? t("dv_year", x.year) : "", find: [nm, x.serial] });
  }
  for (const x of arr(v.audio)) push("audio", "audio", { k: x.err ? "bad" : "ok", s: x.err ? t("dv_drvbad") : t("pr_ready"), sub2: x.err ? errTxt(x.err) : "", name: x.name, desc: x.maker, find: [x.name] });
  for (const x of arr(v.bt)) push("audio", "bt", { k: x.err ? "bad" : x.conn === "yes" ? "ok" : "off", s: x.err ? t("dv_drvbad") : t(x.conn === "yes" ? "dv_conn" : x.conn === "no" ? "dv_notconn" : "dv_paired"), name: x.name, desc: "Bluetooth", v1: t("dv_paired"), find: [x.name] });
  const now = new Set(arr(v.usb).map((x) => x.id));
  for (const x of arr(v.usb)) push("usb", "usb", { k: x.err ? "bad" : "ok", s: x.err ? t("dv_drvbad") : t("dv_working"), sub2: x.err ? errTxt(x.err) : "", name: x.name, desc: t("cls_" + (x.cls || "x")) === "cls_" + (x.cls || "x") ? x.cls || "" : t("cls_" + x.cls), v1: x.id, v2: x.maker, find: [x.name, x.id, x.maker] });
  for (const [id, x] of Object.entries((d && d.usbSeen) || {})) if (!now.has(id) && v.usb) push("usb", "usb", { k: "off", s: t("dv_removed"), sub2: t("dv_lastseen", fmtWhen(x.last).slice(0, 10)), name: x.name, desc: x.cls || "", v1: id, v2: x.maker, find: [x.name, id] });
  for (const x of arr(v.lan)) {
    const ok = x.state === "Reachable" || x.state === "Permanent";
    push("lan", "lan", { k: ok ? "ok" : "off", s: t(ok ? "dv_resp" : "dv_stale"), name: x.ip, desc: [x.name, x.gw ? t("dv_gw") : ""].filter(Boolean).join(" · ") || "—", v1: x.mac, v2: "", find: [x.ip, x.mac, x.name] });
  }
  const rank = { bad: 0, warn: 1, ok: 2, off: 3 };
  out.sort((a, b) => rank[a.k] - rank[b.k]);
  return { has: !!(d && d.dev), items: out, at: d && d.collected };
}
const stPill = (k, s, sub) => `<div><span class="stt s-${k}">${esc(s)}</span>${sub ? `<small>${esc(sub)}</small>` : ""}</div>`;
const DV_CATS = [["printers", "printer"], ["nets", "wifi"], ["drives", "drive"], ["battery", "battery"], ["monitors", "monitor"], ["audio", "audio"], ["usb", "usb"], ["lan", "lan"]];
let dvMore = {};
function devCount(m) { const c = m.items.filter((x) => !x.skip && x.k !== "off"); return [c.filter((x) => x.k !== "bad").length, c.length]; }
function tabDev(p, d) {
  const m = devModel(d, p.ip);
  if (!m.has) return `<div class="empty-state"><b>${t("dv_none")}</b><p class="fine">${t(d ? "dv_none_old" : "dv_none_h")}</p></div>`;
  const [ok, all] = devCount(m), c = (k) => m.items.filter((x) => !x.skip && x.k !== "off" && x.k === k).length;
  const of = (cat) => m.items.filter((x) => x.cat === cat), rdy = (cat) => { const a = of(cat).filter((x) => !x.skip && x.k !== "off"); return [a.filter((x) => x.k !== "bad").length, a.length, a.some((x) => x.k === "bad") ? "bad" : a.some((x) => x.k === "warn") ? "warn" : ""]; };
  const bat = of("battery")[0], tile = ([a, b, cl], lab) => `<div class="${cl}"><b>${a}/${b}</b><span>${lab}</span></div>`;
  const pct = (n) => (all ? (n / all) * 100 : 0);
  let html = `<div class="dv-ready"><div><b class="mono">${ok}/${all}</b><small>${t("dv_ready")}</small></div>
    <div class="meter"><i style="width:${pct(c("ok"))}%;background:var(--ok)"></i><i style="width:${pct(c("warn"))}%;background:var(--warn)"></i><i style="width:${pct(c("bad"))}%;background:var(--bad)"></i></div>
    <div class="r"><small>${t("dv_checked")}</small><span class="mono">${m.at ? fmtWhen(m.at) : "—"}</span></div></div>
    <div class="dv-sum">${tile(rdy("printers"), t("dv_t_pr"))}${tile(rdy("monitors"), t("dv_t_mon"))}${tile(rdy("usb"), "USB")}${bat ? `<div class="${bat.k === "ok" ? "" : bat.k}"><b>${bat.health}%</b><span>${t("dv_t_bat")}</span></div>` : `<div><b>${of("lan").length}</b><span>${t("dv_c_lan")}</span></div>`}</div>`;
  for (const [cat, icn] of DV_CATS) {
    const it = of(cat); if (!it.length) continue;
    const nb = it.filter((x) => x.k === "bad" || x.k === "warn").length, lim = cat === "usb" || cat === "lan" ? 5 : 99, more = it.length > lim && !dvMore[cat];
    const hint = cat === "lan" ? t("dv_lan_h") : cat === "drives" ? t("dv_drv_h") : nb && cat !== "battery" ? t("dv_nbad", nb) : "";
    html += `<div class="dv-sec"><h3>${ic(icn)} ${t("dv_c_" + cat)} <span class="n">${it.length}</span>${hint ? `<span class="dv-hint">${esc(hint)}</span>` : ""}</h3>`;
    if (cat === "battery") {
      const x = it[0], wh = (v) => (v / 1000).toFixed(1);
      html += `<div class="dv-bat"><div><b>${x.health}%</b><span>${t("bt_health")}</span></div><div><b class="mono">${wh(x.bat.full)} / ${wh(x.bat.design)} Wh</b><span>${t("bt_cap")}</span></div><div><b>${x.bat.cycles || "—"}</b><span>${t("bt_cycles")}</span></div>${stPill(x.k, x.s)}<div class="gauge"><i class="g-${x.k}" style="width:${x.health}%"></i></div></div>`;
    } else for (const x of more ? it.slice(0, lim) : it) html += `<div class="dv-row"><span class="dic">${ic(x.icn)}</span><div><b>${esc(x.name)}${x.def ? ` <span class="pill">${esc(x.defTxt || t(cat === "printers" ? "dv_default" : "dv_inuse"))}</span>` : ""}</b><small>${esc(x.desc || "")}</small></div><div><span class="v">${esc(x.v1 || "")}</span><small>${esc(x.v2 || "")}</small></div>${stPill(x.k, x.s, x.sub2)}</div>`;
    if (more) html += `<button type="button" class="dv-more" data-dvmore="${cat}">${t("dv_more", it.length - lim)}</button>`;
    html += `</div>`;
  }
  return html + `<p class="fine">${t("dv_foot")}</p>`;
}
function devTabN(d) { const m = devModel(d); if (!m.has) return ""; const [a, b] = devCount(m); return a < b ? `${a}/${b}` : String(m.items.length); }
// ค้นหาอุปกรณ์ข้ามทุกเครื่อง
function devAll() {
  const rows = [];
  for (const p of peers) { const d = inv[p.ip]; if (!d || !d.dev) continue; const g = pathOf(grpOf(p)).map((x) => x.name).join(" / ");
    for (const x of devModel(d, p.ip).items) if (x.cat !== "battery") rows.push({ ...x, pc: disp(p), ip: p.ip, site: g || t("ungrouped") }); }
  return rows;
}
function renderDevFind() {
  const q = $("#devQ").value.trim().toLowerCase(), all = devAll();
  const hit = q ? all.filter((x) => [x.name, x.pc, x.desc, x.v1, ...(x.find || [])].some((v) => String(v || "").toLowerCase().includes(q))) : [];
  $("#devRes").innerHTML = !all.length ? `<p class="fine">${t("dv_find_empty")}</p>` : !q ? `<p class="fine">${t("dv_find_n", all.length)}</p>` : hit.length ? `<table class="dvt"><tr><th>${t("dv_h_dev")}</th><th>${t("dv_h_type")}</th><th>${t("dv_h_pc")}</th><th>${t("dv_h_site")}</th><th>${t("dv_h_st")}</th></tr>${hit.slice(0, 200).map((x) => `<tr data-info="${esc(x.ip)}"><td><b>${esc(x.name)}</b><small>${esc(x.v1 || "")}</small></td><td>${t("dv_c_" + x.cat)}</td><td>${esc(x.pc)}</td><td>${esc(x.site)}</td><td><span class="stt s-${x.k}">${esc(x.s)}</span></td></tr>`).join("")}</table>` : `<p class="fine">${t("dv_find_no")}</p>`;
}
$("#mDevs").addEventListener("click", () => { $("#toolMenu").hidden = true; $("#devQ").value = ""; renderDevFind(); $("#devDlg").showModal(); $("#devQ").focus(); });
$("#devQ").addEventListener("input", renderDevFind);
$("#devRes").addEventListener("click", (e) => { const r = e.target.closest("[data-info]"); if (r) { $("#devDlg").close(); openInfo(r.dataset.info); } });
$("#devCsv").addEventListener("click", () => {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [[t("dv_h_pc"), "VPN IP", t("dv_h_site"), t("dv_h_type"), t("dv_h_dev"), t("dv_h_detail"), t("dv_h_id"), t("dv_h_st")], ...devAll().map((x) => [x.pc, x.ip, x.site, t("dv_c_" + x.cat), x.name, x.desc, x.v1, x.s])];
  saveFile(`RemoteDesk-devices-${stamp()}.csv`, "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
});
// ---------- AI วิเคราะห์ใบงาน + ให้ Claude แก้ ----------
let aiSet = { on: false };
const FIX_NAME = { printer: "fx_printer", network: "fx_network", cleanup: "fx_cleanup", audio: "fx_audio" };
async function loadAI() { try { aiSet = await api("/api/ai"); } catch {} }
const aiBusy = (a) => a && a.busy && Date.now() - new Date(a.at) < 180000;
function aiCard(k) {
  const a = k.ai;
  const head = (extra) => `<div class="ai-h"><span class="spark">✦</span><b>${t("ai_card")}</b>${extra || ""}</div>`;
  if (!aiSet.on || !aiSet.key) return k.source === "fix" ? "" : `<div class="ai ai-off">${head(`<span class="fine">${t("ai_setup_h")}</span><span style="flex:1"></span><button type="button" class="ghost sm" data-ai-setup>${t("ai_setup")}</button>`)}</div>`;
  if (aiBusy(a)) return `<div class="ai">${head(`<span class="fine">${t("ai_busy")}</span>`)}<div class="ai-skel"><i></i><i></i><i style="width:60%"></i></div></div>`;
  if (!a || (!a.causes && !a.err)) return `<div class="ai">${head(`<span class="fine">${t("ai_none")}</span><span style="flex:1"></span><button type="button" class="primary sm" data-ai-run>${t("ai_run")}</button>`)}</div>`;
  if (a.err) return `<div class="ai">${head(`<span style="flex:1"></span><button type="button" class="ghost sm" data-ai-run>${t("ai_rerun")}</button>`)}<div class="result warn">${esc(a.err)}</div></div>`;
  const conf = { hi: ["c-hi", "ai_c_hi"], md: ["c-md", "ai_c_md"], lo: ["c-lo", "ai_c_lo"] };
  return `<div class="ai">${head(`<span class="fine">· ${fmtWhen(a.at).slice(-5)}${a.ms ? ` · ${t("ai_secs", Math.max(1, Math.round(a.ms / 1000)))}` : ""}</span><span style="flex:1"></span><button type="button" class="ghost sm" data-ai-run>${t("ai_rerun")}</button>`)}
    ${a.selfFix && FIX_NAME[a.selfFix] ? `<div class="ai-self">${ic("phone")}<span>${t("ai_selffix", t(FIX_NAME[a.selfFix]))}</span></div>` : ""}
    ${(a.causes || []).length ? `<div><h5>${t("ai_causes")}</h5>${a.causes.map((c, i) => { const cf = conf[c.conf] || conf.md; return `<div class="cause"><span class="n">${i + 1}</span><div><b>${esc(c.title)}</b><small>${esc(c.why || "")}</small></div><span class="conf ${cf[0]}">${t(cf[1])}</span></div>`; }).join("")}</div>` : ""}
    ${(a.steps || []).length ? `<div><h5>${t("ai_steps")}</h5><ol class="ai-steps">${a.steps.map((x) => `<li>${esc(x.text)}${x.note ? ` <small>(${esc(x.note)})</small>` : ""}</li>`).join("")}</ol></div>` : ""}
    ${a.caution ? `<div class="ai-warn">${t("ai_caution")} ${esc(a.caution)}</div>` : ""}
    ${(a.refs || []).length ? `<div class="refs">${a.refs.map((r) => `<span>${esc(r)}</span>`).join("")}</div>` : ""}
    <div class="fine">${t("ai_disc")}</div></div>`;
}
function briefOf(k, mode, withAI) {
  const p = peerBy(k.ip), g = p ? pathOf(grpOf(p)) : [], site = [...g].reverse().find((x) => x.contact || x.phone) || {}, d = k.diag || {}, iv = (p && inv[p.ip]) || {};
  const L = [];
  L.push(t("cc_l_job", k.id, k.title));
  if (p) L.push(t("cc_l_pc", disp(p), p.ip, g.map((x) => x.name).join(" / ") || t("ungrouped"), String(d.user || iv.user || "").split("\\").pop() || "—", p.online ? t("online") : t("offline")));
  const ct = k.contact || [site.contact, site.phone].filter(Boolean).join(" ");
  if (ct) L.push(t("cc_l_contact", ct));
  if (k.text) L.push(t("cc_l_text", k.text.replace(/\s+/g, " ")));
  if (k.diag) {
    L.push("", t("cc_l_diag", fmtWhen(k.created).slice(-5)));
    for (const x of arr(d.printers).filter((x) => !isVirtualPr(x))) { const [, s] = prState(x); L.push(`- ${t("dv_c_printers")} ${x.name}${x.def ? ` (${t("dv_default")})` : ""}: ${s}${x.jobs > 0 ? ` · ${t("dv_jobs", x.jobs)}` : ""}`); }
    if (d.ssid) L.push(`- Wi-Fi ${d.ssid}${d.signal ? ` ${t("dv_sig")} ${d.signal}%` : ""}`);
    for (const x of arr(d.badDevs)) L.push(`- ${x.name}: ${errTxt(x.err)}`);
    L.push(`- ${t("s_disk")} ${d.diskGB ? t("free_pct", Math.round((d.diskFreeGB / d.diskGB) * 100)) : "—"} · RAM ${d.ramUsedGB}/${d.ramGB} GB · ${d.net === false ? t("net_down") : d.dns === false ? t("dns_down") : t("net_ok")}${d.crashes1h ? ` · ${t("crash_1h")} ${d.crashes1h}` : ""}`);
    for (const e of arr(d.errors).slice(0, 4)) L.push(`- ${fmtWhen(e.at).slice(-5)} ${e.src}: ${String(e.msg).slice(0, 140)}`);
  }
  if (iv.model) L.push("", t("cc_l_inv", [modelOf(iv), winShort(iv), iv.ramGB && `RAM ${iv.ramGB} GB`].filter(Boolean).join(" · ")));
  const a = k.ai;
  if (withAI && a && a.causes) { L.push("", t("cc_l_ai")); a.causes.forEach((c, i) => L.push(`${i + 1}. ${c.title}${c.why ? ` — ${c.why}` : ""}`)); if (a.selfFix && FIX_NAME[a.selfFix]) L.push(t("cc_l_self", t(FIX_NAME[a.selfFix]))); }
  const sim = similar(k); if (sim) L.push("", t("cc_l_sim", sim.id, sim.title, sim.log[sim.log.length - 1].text));
  const logs = (k.log || []).filter((l) => !/^ส่งให้ Claude แก้$/.test(l.text)).slice(-4); if (logs.length) { L.push("", t("cc_l_log")); logs.forEach((l) => L.push(`- ${fmtWhen(l.at).slice(-5)} ${l.text}`)); }
  L.push("", t("cc_l_how"), t("cc_l_h1", p ? disp(p) : "—"), t(mode === "report" ? "cc_l_h2r" : "cc_l_h2f"), t("cc_l_h3"), t("cc_l_h4", k.id));
  return L.join("\n");
}
let ccK = null, ccMode = "fix";
function renderBrief() { $("#ccBrief").textContent = briefOf(ccK, ccMode, $("#ccAI").checked); $$("#ccMode [data-ccm]").forEach((b) => b.classList.toggle("on", b.dataset.ccm === ccMode)); }
async function ccCopy() { try { await navigator.clipboard.writeText($("#ccBrief").textContent); $("#ccDone").textContent = t("cc_copied"); } catch { $("#ccDone").textContent = t("cc_copyfail"); } }
async function openClaude(k) {
  ccK = k; ccMode = "fix"; $("#ccAI").checked = true; $("#ccDone").textContent = "";
  $("#ccTitle").textContent = t("cc_title", k.id); renderBrief(); $("#ccDlg").showModal(); await ccCopy();
  if (!k.claude) { await tkPost({ id: k.id, claude: true }); if ($("#reqDlg").open) renderTicket(); renderToday(); }
}
$("#ccMode").addEventListener("click", (e) => { const b = e.target.closest("[data-ccm]"); if (b) { ccMode = b.dataset.ccm; renderBrief(); ccCopy(); } });
$("#ccAI").addEventListener("change", () => { renderBrief(); ccCopy(); });
$("#ccCopy").addEventListener("click", ccCopy);
// ตั้งค่า AI
function paintAI() {
  $("#aiOn").checked = !!aiSet.on; $("#aiBox").classList.toggle("dim", !aiSet.on);
  $("#aiKey").value = aiSet.key || ""; $("#aiModel").value = aiSet.model || "claude-sonnet-5-5";
  $("#aiAuto").checked = aiSet.auto !== false && (aiSet.auto || !aiSet.key); $("#aiShot").checked = !!aiSet.shot;
  const u = aiSet.use || {}; $("#aiUse").textContent = t("ai_use", u.calls || 0, Math.round(((u.in || 0) + (u.out || 0)) / 1000));
}
async function aiSave(extra) {
  try { await api("/api/ai", { save: { on: $("#aiOn").checked, key: $("#aiKey").value.trim(), model: $("#aiModel").value, auto: $("#aiAuto").checked, shot: $("#aiShot").checked } }); await loadAI(); paintAI(); if (!extra) toast(t("ai_saved")); return true; }
  catch (e) { toast(e.message, true); return false; }
}
$("#aiOn").addEventListener("change", () => { $("#aiBox").classList.toggle("dim", !$("#aiOn").checked); if (!$("#aiOn").checked || aiSet.key) aiSave(); });
$("#aiSave").addEventListener("click", () => aiSave());
$("#aiTest").addEventListener("click", async () => { if (!(await aiSave(1))) return; $("#aiTest").disabled = true; try { const r = await api("/api/ai", { test: true }); toast(t("ai_test_ok", r.model)); await loadAI(); paintAI(); } catch (e) { toast(e.message, true); } $("#aiTest").disabled = false; });
// ---------- ประวัติซ่อม (รวมทุกอย่างที่เคยทำกับเครื่องนี้) ----------
let rpList = [], rpF = "all", rpForm = null, rpDelArm = 0, rpEd = null, rpHistOpen = 0;
const RP_KIND = ["sw", "part", "app", "virus", "net", "other"], RP_WHERE = ["remote", "site", "shop"];
async function loadRepairs(ip) { try { rpList = await api("/api/repairs?ip=" + encodeURIComponent(ipsOf(ip).join(","))); } catch { rpList = []; } }
function rpEvents(ip) {
  const ev = [], d = inv[ip] || {};
  for (const h of infoHist) {
    const tk = tks.find((k) => (k.sessions || []).includes(h.id));
    ev.push({ at: h.at, type: "rem", tags: [[t("w_remote") + (h.done && h.dur > 0 ? " · " + fmtDur(h) : ""), "rem"], ...(tk ? [[tk.id, "auto"]] : [])], title: h.note || t("rp_nonote"), dim: !h.note, f: ["sw"] });
  }
  for (const r of rpList) ev.push({ at: r.at, type: r.where === "remote" ? "rem" : "site", tags: [[t("rw_" + r.where), r.where === "remote" ? "rem" : "site"], [t("rk_" + r.kind), r.kind === "part" ? "hw" : "auto"], ...(r.ticket ? [[r.ticket, "auto"]] : []), ...(r.by === "claude" ? [[t("by_claude"), "cl"]] : [])], title: r.text, part: r.part, id: r.id, kind: r.kind, edits: r.edits || [], f: [r.kind === "part" ? "part" : "sw", r.where !== "remote" ? "site" : ""] });
  for (const k of tks.filter((x) => x.ip === ip && x.source === "fix")) ev.push({ at: k.created, type: "self", tags: [[t("src_fix"), "self"]], title: k.title.replace(/^[^:]+:\s*/, "") + (k.text ? " — " + k.text : ""), f: ["self"] });
  for (const c of d.applog || []) ev.push({ at: c.at, type: "auto", tags: [[t("rp_auto"), "auto"]], title: [(c.added || []).length ? t("rp_add", c.added.join(", ")) : "", (c.removed || []).length ? t("rp_rem", c.removed.join(", ")) : ""].filter(Boolean).join(" · "), f: ["sw"] });
  for (const x of arr(d.devlog)) {
    const title = x.kind === "battery" ? t("dl_bat", x.a, x.b) : x.act === "chg" ? t("dl_chg_" + x.kind, x.a, x.b) : t(`dl_${x.act}_${x.kind}`, x.a);
    const day = new Date(x.at).toDateString(), has = rpList.some((r) => new Date(r.at).toDateString() === day);
    ev.push({ at: x.at, type: "auto", tags: [[t("rp_auto"), "auto"], [t(x.kind === "battery" ? "dl_t_bat" : "dl_t_dev"), "hw"]], title, hwAsk: x.kind === "monitor" && x.act === "chg" && !has ? title : "", f: ["part"] });
  }
  for (const h of d.hwlog || []) {
    const day = new Date(h.at).toDateString(), has = rpList.some((r) => r.kind === "part" && new Date(r.at).toDateString() === day);
    ev.push({ at: h.at, type: "auto", tags: [[t("rp_auto"), "auto"], [t("rk_part"), "hw"]], title: t("rp_hw", h.what, h.from, h.to), hwAsk: has ? "" : `${h.what}: ${h.from} → ${h.to}`, f: ["part"] });
  }
  return ev.sort((a, b) => new Date(b.at) - new Date(a.at));
}
function tabHist() {
  const ip = infoIp, ev = rpEvents(ip);
  const list = ev.filter((e) => rpF === "all" || e.f.includes(rpF));
  const mins = Math.round(infoHist.reduce((a, h) => a + (h.dur > 0 ? h.dur : 0), 0) / 60);
  const parts = rpList.filter((r) => r.kind === "part").length + ((inv[ip] || {}).hwlog || []).filter((h) => !rpList.some((r) => r.kind === "part" && new Date(r.at).toDateString() === new Date(h.at).toDateString())).length;
  const last = ev.find((e) => e.type !== "auto");
  const f = rpForm;
  let mon = "";
  return `<div class="rp-sum"><div><b>${ev.filter((e) => e.type !== "auto").length}</b><span>${t("rp_s_n")}</span></div><div><b>${mins >= 60 ? `${Math.floor(mins / 60)} ${t("hr")} ${String(mins % 60).padStart(2, "0")}` : `${mins} ${t("min")}`}</b><span>${t("rp_s_t")}</span></div><div><b>${parts}</b><span>${t("rp_s_p")}</span></div><div><b>${last ? fmtWhen(last.at).slice(0, 10) : "—"}</b><span>${t("rp_s_l")}</span></div></div>
    <div class="rp-bar">${["all", "sw", "part", "site", "self"].map((k) => `<button type="button" class="chip ${rpF === k ? "on" : ""}" data-rpf="${k}">${t("rpf_" + k)}</button>`).join("")}<span style="flex:1"></span>
      <button class="ghost sm" type="button" id="rpExport">${t("bk_export_s")}</button><button class="primary sm" type="button" id="rpAdd">${ic("plus")}${t("rp_add_btn")}</button></div>
    ${f ? `<div class="rp-form">
      <label>${t("rp_f_when")}<input type="datetime-local" id="rpAt" value="${esc(f.at)}"></label>
      <label>${t("rp_f_where")}<span class="seg2">${RP_WHERE.map((w) => `<button type="button" class="${f.where === w ? "on" : ""}" data-rpw="${w}">${t("rw_" + w)}</button>`).join("")}</span></label>
      <label class="full">${t("rp_f_kind")}<span class="kinds">${RP_KIND.map((k) => `<button type="button" class="${f.kind === k ? "on" : ""}" data-rpk="${k}">${t("rk_" + k)}</button>`).join("")}</span></label>
      <label class="full">${t("rp_f_text")}<textarea id="rpText" rows="3" placeholder="${esc(t("rp_f_text_ph"))}">${esc(f.text)}</textarea></label>
      <div class="act"><button class="ghost sm" type="button" id="rpCancel">${t("cancel")}</button><button class="primary sm" type="button" id="rpSave">${t("save")}</button></div></div>` : ""}
    ${list.length ? `<div class="rp-tl">${list.map((e) => { const m = new Date(e.at).toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { month: "long", year: "numeric" }); const head = m !== mon ? ((mon = m), `<div class="rp-m">${esc(m)}</div>`) : "";
      return `${head}<div class="rp-ev k-${e.type}"><div class="h"><time class="mono">${fmtWhen(e.at)}</time>${e.tags.map(([x, c]) => `<span class="tag k-${c}">${esc(x)}</span>`).join("")}${e.edits && e.edits.length ? `<button type="button" class="tag k-edited" data-rphist="${e.id}" aria-expanded="${rpHistOpen === e.id}">${t("rp_edited")}</button>` : ""}${e.id ? `<span class="rp-acts">${rpEd && rpEd.id === e.id ? "" : `<button type="button" class="rp-del" data-rped="${e.id}">${t("rp_edit")}</button>`}<button type="button" class="rp-del" data-rpdel="${e.id}">${t(rpDelArm === e.id ? "rp_del2" : "rp_del")}</button></span>` : ""}</div>
        ${rpEd && rpEd.id === e.id ? `<div class="rp-form rp-edf"><label class="full">${t("rp_f_kind")}<span class="kinds">${RP_KIND.map((k) => `<button type="button" class="${rpEd.kind === k ? "on" : ""}" data-rpek="${k}">${t("rk_" + k)}</button>`).join("")}</span></label>
          <label class="full">${t("rp_f_text")}<textarea id="rpEdText" rows="3">${esc(rpEd.text)}</textarea></label>
          <div class="act"><button class="ghost sm" type="button" id="rpEdCancel">${t("cancel")}</button><button class="primary sm" type="button" id="rpEdSave">${t("save")}</button></div></div>` : `<b class="${e.dim ? "dim" : ""}">${esc(e.title)}</b>`}
        ${rpHistOpen === e.id && e.edits && e.edits.length ? `<ol class="rp-edits">${e.edits.slice().reverse().map((x) => `<li><time class="mono">${fmtWhen(x.at)}</time> ${t("rp_before")} <span class="tag k-auto">${esc(t("rk_" + x.kind))}</span> ${esc(x.text)}</li>`).join("")}</ol>` : ""}${e.part ? `<div class="meta">${t("rp_f_part")} <span class="mono">${esc(e.part)}</span></div>` : ""}${e.hwAsk ? `<div class="meta">${t("rp_hw_ask")} <button type="button" class="link" data-rphw="${esc(e.hwAsk)}">${t("rp_add_btn")}</button></div>` : ""}</div>`; }).join("")}</div>`
      : `<div class="empty-state"><b>${t("rp_none")}</b><p class="fine">${t("rp_none_h")}</p></div>`}`;
}
const nowLocal = () => { const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60000); return d.toISOString().slice(0, 16); };
function rpOpenForm(pre) { rpForm = { at: nowLocal(), where: "site", kind: "sw", text: "", part: "", ticket: "", ...(pre || {}) }; renderInfo(); setTimeout(() => $("#rpText") && $("#rpText").focus(), 30); }
function rpSync() { if (!rpForm) return; rpForm.at = $("#rpAt").value; rpForm.text = $("#rpText").value; }
$("#infoBody").addEventListener("click", async (e) => {
  const el = (sel) => e.target.closest(sel);
  if (el("[data-dvmore]")) { dvMore[el("[data-dvmore]").dataset.dvmore] = 1; return renderInfo(); }
  if (el("[data-puinstall]")) { const ip = el("[data-puinstall]").dataset.puinstall; $("#infoDlg").close(); scOpenScript(t("pu_job"), "ps", WU_INSTALL, [ip]); return; }
  if (el("[data-rpf]")) { rpSync(); rpF = el("[data-rpf]").dataset.rpf; return renderInfo(); }
  if (el("#rpAdd")) return rpOpenForm();
  if (el("[data-rphw]")) return rpOpenForm({ kind: "part", where: "site", text: el("[data-rphw]").dataset.rphw });
  if (el("[data-rpw]")) { rpSync(); rpForm.where = el("[data-rpw]").dataset.rpw; return renderInfo(); }
  if (el("[data-rpk]")) { rpSync(); rpForm.kind = el("[data-rpk]").dataset.rpk; return renderInfo(); }
  if (el("#rpCancel")) { rpForm = null; return renderInfo(); }
  if (el("#rpSave")) {
    rpSync(); if (!rpForm.text.trim()) return $("#rpText").focus();
    try {
      rpList = await api("/api/repairs?ip=" + encodeURIComponent(ipsOf(infoIp).join(",")), { create: { ip: infoIp, at: new Date(rpForm.at || Date.now()).toISOString(), where: rpForm.where, kind: rpForm.kind, text: rpForm.text, part: rpForm.part, ticket: rpForm.ticket } });
      rpForm = null; toast(t("rp_saved")); if (rpList.some((r) => r.ticket)) loadTickets(); renderInfo();
    } catch (err) { toast(err.message, true); }
    return;
  }
  if (el("[data-rphist]")) { const id = +el("[data-rphist]").dataset.rphist; rpHistOpen = rpHistOpen === id ? 0 : id; return renderInfo(); }
  if (el("[data-rped]")) { const r = rpList.find((x) => x.id === +el("[data-rped]").dataset.rped); if (r) { rpEd = { id: r.id, kind: r.kind, text: r.text }; renderInfo(); setTimeout(() => $("#rpEdText") && $("#rpEdText").focus(), 30); } return; }
  if (el("[data-rpek]")) { rpEd.text = $("#rpEdText").value; rpEd.kind = el("[data-rpek]").dataset.rpek; return renderInfo(); }
  if (el("#rpEdCancel")) { rpEd = null; return renderInfo(); }
  if (el("#rpEdSave")) {
    rpEd.text = $("#rpEdText").value; if (!rpEd.text.trim()) return $("#rpEdText").focus();
    try { rpList = await api("/api/repairs?ip=" + encodeURIComponent(ipsOf(infoIp).join(",")), { update: { id: rpEd.id, kind: rpEd.kind, text: rpEd.text } }); rpEd = null; toast(t("rp_saved2")); renderInfo(); } catch (err) { toast(err.message, true); }
    return;
  }
  const del = el("[data-rpdel]");
  if (del) { const id = +del.dataset.rpdel; if (rpDelArm !== id) { rpDelArm = id; return renderInfo(); } rpDelArm = 0; try { rpList = await api("/api/repairs?ip=" + encodeURIComponent(ipsOf(infoIp).join(",")), { delete: id }); renderInfo(); } catch (err) { toast(err.message, true); } return; }
  if (el("#rpExport")) {
    const p = peers.find((x) => x.ip === infoIp), cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const rows = [[t("h_when"), t("rp_c_type"), t("rp_f_text"), t("rp_f_part")], ...rpEvents(infoIp).map((x) => [fmtWhen(x.at), x.tags.map((g) => g[0]).join(" / "), x.title, x.part || ""])];
    saveFile(`RemoteDesk-${(p ? disp(p) : infoIp).replace(/[^\w฀-๿-]+/g, "_")}-history-${stamp()}.csv`, "﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  }
});
// รายชื่อโปรแกรมที่ติดตั้ง
function appRows(d) {
  const x = arr(d.appsx);
  if (x.length) return x.map((a) => ({ n: a.n, v: a.v, p: a.p, d: /^\d{8}$/.test(a.d || "") ? `${a.d.slice(6, 8)}/${a.d.slice(4, 6)}/${+a.d.slice(0, 4) + (lang === "th" ? 543 : 0)}` : "", ds: a.d || "", mb: a.mb || 0 }));
  return arr(d.apps).map((n) => ({ n, v: "", p: "", d: "", ds: "", mb: 0 }));
}
let appSort = "name";
function renderApps() {
  const d = inv[infoIp] || {}, q = $("#appsQ").value.trim().toLowerCase();
  const added = new Set((d.chg && d.chg.added) || []);
  let l = appRows(d).filter((a) => !q || [a.n, a.p, a.v].some((v) => String(v || "").toLowerCase().includes(q)));
  l.sort(appSort === "new" ? (a, b) => (b.ds || "").localeCompare(a.ds || "") || a.n.localeCompare(b.n) : appSort === "size" ? (a, b) => b.mb - a.mb : (a, b) => a.n.localeCompare(b.n));
  $("#appsN").textContent = t("apps_n", l.length);
  $$("#appsSort [data-as]").forEach((b) => b.classList.toggle("on", b.dataset.as === appSort));
  $("#appsList").innerHTML = l.length ? `<table class="ovt apt"><thead><tr><th>${t("apps_h_name")}</th><th>${t("apps_h_ver")}</th><th>${t("apps_h_pub")}</th><th>${t("apps_h_date")}</th><th class="r">${t("apps_h_size")}</th></tr></thead><tbody>${l.map((a) => `<tr><td><b>${esc(a.n)}</b>${added.has(a.n) ? ` <span class="wchip mid">${t("apps_new")}</span>` : ""}${RT_RE.test(a.n) ? ` <span class="wchip act">${t("apps_rt")}</span>` : ""}</td><td class="mono">${esc(a.v || "—")}</td><td>${esc(a.p || "—")}</td><td class="nowrap">${esc(a.d || "—")}</td><td class="r mono">${a.mb ? (a.mb >= 1024 ? (a.mb / 1024).toFixed(1) + " GB" : a.mb + " MB") : "—"}</td></tr>`).join("")}</tbody></table>` : `<p class="fine">${t("no_match")}</p>`;
}
function openApps() { const p = peers.find((x) => x.ip === infoIp); $("#appsTitle").textContent = t("apps_t", p ? disp(p) : infoIp); $("#appsQ").value = ""; renderApps(); $("#appsDlg").showModal(); $("#appsQ").focus(); }
$("#appsQ").addEventListener("input", renderApps);
$("#appsSort").addEventListener("click", (e) => { const b = e.target.closest("[data-as]"); if (b) { appSort = b.dataset.as; renderApps(); } });
$("#appsCsv").addEventListener("click", () => {
  const p = peers.find((x) => x.ip === infoIp), cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const rows = [[t("apps_h_name"), t("apps_h_ver"), t("apps_h_pub"), t("apps_h_date"), "MB"], ...appRows(inv[infoIp] || {}).map((a) => [a.n, a.v, a.p, a.d, a.mb || ""])];
  saveFile(`RemoteDesk-${(p ? disp(p) : infoIp).replace(/[^\w\u0E00-\u0E7F-]+/g, "_")}-programs-${stamp()}.csv`, "\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
});
$("#infoBody").addEventListener("click", (e) => { if (e.target.closest("[data-apps]")) openApps(); });
$("#ihTabs").addEventListener("click", (e) => { const b = e.target.closest("[data-tab]"); if (b) { infoTab = b.dataset.tab; renderInfo(); } });
$("#infoBody").addEventListener("click", (e) => { const c = e.target.closest("[data-copyv]"); if (c) navigator.clipboard.writeText(c.dataset.copyv).then(() => toast(t("copied"))); });
let inv = {};
async function loadInv() {
  try {
    const r = await api("/api/inventory"); inv = r.items || {}; fillMergedInv(); renderPeers(); drawTopo(); renderNav(); mergeBanner(); if ($("#infoDlg").open) renderInfo(); loadTickets();
    if (r.moved && r.moved.length) toast(t("recv_auto", r.moved.length, r.dir));
  } catch {}
}
$("#pushGo").addEventListener("click", async () => {
  const b = $("#pushGo"); b.disabled = true; b.textContent = t("push_sending");
  try {
    const r = await api("/api/pushsetup", { ip: infoIp });
    try { await navigator.clipboard.writeText(r.link); } catch {}
    const box = $("#pushRes"); box.hidden = false; box.innerHTML = t(r.connected ? "push_done" : "push_done_norc") +
      `<div class="pushlink"><code>${esc(r.link)}</code><button class="ghost" type="button" id="pushCopy">${t("push_copy")}</button></div>`;
    $("#pushCopy").onclick = async () => { try { await navigator.clipboard.writeText(r.link); toast(t("push_copy") + " ✓"); } catch {} };
    b.textContent = t("push_again");
  } catch (err) { toast(err.message, true); b.textContent = t("push_new"); }
  b.disabled = false;
});
setInterval(loadInv, 60000);
$("#infoGo").addEventListener("click", () => { const p = peers.find((x) => x.ip === infoIp); if (p) connect(p.ip, disp(p)); });
$("#infoEdit").addEventListener("click", () => { $("#infoDlg").close(); openEdit(infoIp); });
$("#peerSearch").addEventListener("input", renderPeers);
function selectGroup(id) { sel = id; lsSet("rd.sel", sel); setView("fleet"); renderPeers(); drawTopo(); }
function onNav(e) {
  const tw = e.target.closest("[data-tw]");
  if (tw) { e.stopPropagation(); const id = tw.dataset.tw; tclosed.has(id) ? tclosed.delete(id) : tclosed.add(id); lsSet("rd.tclosed", [...tclosed]); return renderTree(); }
  const gm = e.target.closest("[data-gmenu]");
  if (gm) { e.stopPropagation(); return openGroup(gm.dataset.gmenu); }
  const gs = e.target.closest("[data-gsub]");
  if (gs) return openGroup(null, gs.dataset.gsub);
  const sn = e.target.closest("[data-sel]");
  if (sn) selectGroup(sn.dataset.sel);
}
$("#groupTree").addEventListener("click", onNav);
$("#groupTree").addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onNav(e); } });
$("#crumbs").addEventListener("click", onNav);
$("#grpInfo").addEventListener("click", onNav);

// ลากการ์ดเครื่องไปวางที่กลุ่ม
$("#peerList").addEventListener("dragstart", (e) => { const c = e.target.closest(".peer"); if (!c) return; e.dataTransfer.setData("text/plain", c.dataset.ip); e.dataTransfer.effectAllowed = "move"; c.classList.add("dragging"); });
$("#peerList").addEventListener("dragend", () => $$(".peer.dragging").forEach((x) => x.classList.remove("dragging")));
// ลากกลุ่มในแถบข้าง — สลับลำดับ / ซ้อนเข้ากลุ่มอื่น / ออกมาเป็นกลุ่มใหญ่
let gDrag = null, gPlan = null;
const gIsDesc = (a, b) => { for (let i = 0; a && i < 100; i++) { if (a === b) return true; a = (gById(a) || {}).parent || ""; } return false; };
function gClear() {
  $$(".tnode.into,.tnode.no").forEach((x) => x.classList.remove("into", "no"));
  $("#rootDrop").classList.remove("into");
  const l = $(".ins"); if (l) l.remove();
}
function gLine(row, below) {
  const t = $("#groupTree"), r = row.getBoundingClientRect(), b = t.getBoundingClientRect();
  const el = document.createElement("div"); el.className = "ins";
  el.style.left = (8 + (+row.dataset.depth || 0) * 16) + "px"; el.style.right = "8px";
  el.style.top = ((below ? r.bottom : r.top) - b.top + t.scrollTop - 1) + "px";
  t.appendChild(el);
}
$("#groupTree").addEventListener("dragstart", (e) => {
  const h = e.target.closest(".thdl[draggable]"); if (!h) return;
  const n = h.closest(".tnode"); if (!n) return;
  gDrag = n.dataset.sel; n.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move"; e.dataTransfer.setData("text/plain", "");
  try { e.dataTransfer.setDragImage(n, 24, n.offsetHeight / 2); } catch {}
  $("#rootDrop").hidden = false;
});
$("#groupTree").addEventListener("dragend", () => {
  $$(".tnode.dragging").forEach((x) => x.classList.remove("dragging"));
  gClear(); gDrag = null; gPlan = null; $("#rootDrop").hidden = true;
});
$("#groupTree").addEventListener("dragover", (e) => {
  if (!gDrag) return;
  const n = e.target.closest(".tnode[data-depth]"); gClear(); gPlan = null;
  if (!n) return;
  e.preventDefault();
  const id = n.dataset.sel;
  if (id === gDrag || gIsDesc(id, gDrag)) { n.classList.add("no"); gPlan = { bad: true }; return; }
  const r = n.getBoundingClientRect(), y = e.clientY - r.top, h = r.height;
  if (y < h * 0.3) { gLine(n, false); gPlan = { type: "before", target: id }; }
  else if (y > h * 0.7) { gLine(n, true); gPlan = { type: "after", target: id }; }
  else { n.classList.add("into"); gPlan = { type: "into", target: id }; }
}, true);
["dragover", "dragenter"].forEach((ev) => $("#rootDrop").addEventListener(ev, (e) => {
  if (!gDrag) return; e.preventDefault(); gClear(); $("#rootDrop").classList.add("into"); gPlan = { type: "root" };
}));
async function gApply(e) {
  e.preventDefault();
  if (!gDrag || !gPlan || gPlan.bad) { gClear(); return; }
  const id = gDrag, plan = gPlan;
  gClear(); gDrag = null; gPlan = null; $("#rootDrop").hidden = true;
  let parent = "", before = "";
  if (plan.type === "into") parent = plan.target;
  else if (plan.type !== "root") {
    const tg = gById(plan.target); if (!tg) return;
    parent = tg.parent || "";
    if (plan.type === "before") before = tg.id;
    else { const sib = kids(parent).filter((g) => g.id !== id); const k = sib.findIndex((g) => g.id === tg.id); before = k >= 0 && sib[k + 1] ? sib[k + 1].id : ""; }
  }
  try {
    const r = await api("/api/groups", { move: { id, parent, before } });
    groups = r.groups || groups; renderPeers(); drawTopo();
    toast(t("g_moved", (gById(id) || {}).name || ""));
  } catch (err) { toast(err.message, true); }
}
$("#groupTree").addEventListener("drop", gApply, true);
$("#rootDrop").addEventListener("drop", gApply);

$("#groupTree").addEventListener("dragover", (e) => { const n = e.target.closest("[data-drop]"); if (!n || gDrag) return; e.preventDefault(); $$(".tnode.drop").forEach((x) => x !== n && x.classList.remove("drop")); n.classList.add("drop"); });
$("#groupTree").addEventListener("dragleave", (e) => { const n = e.target.closest("[data-drop]"); if (n && !n.contains(e.relatedTarget)) n.classList.remove("drop"); });
$("#groupTree").addEventListener("drop", async (e) => {
  const n = e.target.closest("[data-drop]"); if (!n || gDrag) return;
  e.preventDefault(); n.classList.remove("drop");
  const ip = e.dataTransfer.getData("text/plain"), gid = n.dataset.drop || "";
  if (!ip) return;
  try { labels = await api("/api/assign", { ip, groupId: gid }); renderPeers(); drawTopo(); toast(t("moved_to", gid ? gById(gid).name : t("ungrouped"))); }
  catch (err) { toast(err.message, true); }
});

// กล่องสร้าง/แก้กลุ่ม
const COLORS = ["#2563eb", "#0891b2", "#16a34a", "#ca8a04", "#ea580c", "#dc2626", "#db2777", "#7c3aed", "#64748b"];
let gEdit = null, gPick = "";
function groupOptions(excl) {
  const out = [];
  const walk = (pid, d) => kids(pid).forEach((g) => { if (!excl.has(g.id)) { out.push(`<option value="${esc(g.id)}">${"\u2003".repeat(d)}${esc(g.name)}</option>`); walk(g.id, d + 1); } });
  walk("", 0);
  return out.join("");
}
function paintSwatches() {
  $("#gColors").innerHTML = COLORS.map((c) => `<button type="button" data-col="${c}" class="${gPick === c ? "on" : ""}" style="background:${c}" aria-label="${c}"></button>`).join("");
}
function openGroup(id, parent) {
  const g = id ? gById(id) : null;
  gEdit = g ? g.id : null;
  $("#grpDlgTitle").textContent = t(g ? "g_edit" : "new_group");
  $("#gName").value = g ? g.name : "";
  $("#gParent").innerHTML = `<option value="">${esc(t("g_noparent"))}</option>` + groupOptions(g ? subtree(g.id) : new Set());
  $("#gParent").value = g ? (g.parent || "") : (parent || (sel && sel !== "__none__" ? sel : ""));
  gPick = g ? (g.color || "") : COLORS[groups.length % COLORS.length];
  paintSwatches();
  $("#gAddress").value = g ? (g.address || "") : "";
  $("#gContact").value = g ? (g.contact || "") : "";
  $("#gPhone").value = g ? (g.phone || "") : "";
  const del = $("#gDelete"); del.hidden = !g; del.classList.remove("armed"); del.textContent = t("g_delete");
  $("#grpDlg").showModal(); $("#gName").focus();
}
$("#gColors").addEventListener("click", (e) => { const b = e.target.closest("[data-col]"); if (b) { gPick = gPick === b.dataset.col ? "" : b.dataset.col; paintSwatches(); } });
$("#grpForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  if (e.submitter && e.submitter.value === "cancel") return $("#grpDlg").close();
  const name = $("#gName").value.trim(); if (!name) return $("#gName").focus();
  try {
    const r = await api("/api/groups", { group: { id: gEdit || "", name, parent: $("#gParent").value, color: gPick, address: $("#gAddress").value.trim(), contact: $("#gContact").value.trim(), phone: $("#gPhone").value.trim() } });
    groups = r.groups || [];
    if (!gEdit) { sel = r.id; lsSet("rd.sel", sel); const par = gById(r.id).parent; if (par) tclosed.delete(par); }
    $("#grpDlg").close(); toast(t("saved")); renderPeers(); drawTopo();
  } catch (err) { toast(err.message, true); }
});
$("#gDelete").addEventListener("click", async (e) => {
  const b = e.currentTarget;
  if (!b.classList.contains("armed")) { b.classList.add("armed"); b.textContent = t("g_delete_confirm"); return; }
  try { const r = await api("/api/groups", { delete: gEdit }); groups = r.groups || []; if (sel === gEdit) { sel = ""; lsSet("rd.sel", ""); } $("#grpDlg").close(); toast(t("g_deleted")); await loadPeers(); }
  catch (err) { toast(err.message, true); }
});
$("#grpAdd").addEventListener("click", () => openGroup(null));
$("#grpAdd2").addEventListener("click", () => openGroup(null));
$("#selfMini").addEventListener("click", () => $("#selfDlg").showModal());

function openEdit(ip) {
  const p = peers.find((x) => x.ip === ip); if (!p) return;
  editIp = ip;
  $("#editOrig").textContent = p.name; $("#editIp").textContent = p.ip;
  $("#editName").value = (labels[ip] && labels[ip].name) || "";
  $("#editName").placeholder = p.name;
  $("#editGroup").innerHTML = `<option value="">${esc(t("none_group"))}</option>` + groupOptions(new Set());
  $("#editGroup").value = grpOf(p);
  $("#editNote").value = (labels[ip] && labels[ip].note) || "";
  $("#editDlg").showModal(); $("#editName").focus();
}
async function saveLabel(name, groupId, note) {
  try { labels = await api("/api/labels", { ip: editIp, name, groupId, note }); $("#editDlg").close(); toast(t("saved")); peers.sort((a, b) => (b.online - a.online) || disp(a).localeCompare(disp(b)) || ipCmp(a, b)); renderPeers(); drawTopo(); }
  catch (e) { toast(e.message, true); }
}
$("#editForm").addEventListener("submit", (e) => { e.preventDefault(); if (e.submitter && e.submitter.value === "cancel") return $("#editDlg").close(); saveLabel($("#editName").value.trim(), $("#editGroup").value, $("#editNote").value.trim()); });

async function toggleBell(ip) {
  const on = !(settings.watch && settings.watch[ip]);
  if (on && !settings.lineToken) { toast(t("need_line"), true); return openSettings(); }
  try { await api("/api/watch", { ip, on }); settings.watch = { ...settings.watch }; if (on) settings.watch[ip] = true; else delete settings.watch[ip]; renderPeers(); toast(t(on ? "bell_on" : "bell_off")); }
  catch (e) { toast(e.message, true); }
}
function openSettings() {
  $("#lineToken").value = settings.lineToken || ""; $("#lineTo").value = settings.lineTo || "";
  $("#instKey").value = settings.instKey || ""; $("#instPw").value = settings.instPw || "";
  $("#instSaved").hidden = !settings.instKey;
  paintTsOA(); loadPair();
  loadMobile(); loadAI().then(paintAI);
  paintSetTabs();
}
// ---------- ดูบนมือถือ ----------
let mobUrl = "", mobArm = false;
function paintMobile(r) {
  $("#mobSw").checked = !!r.on; mobUrl = r.url || "";
  $("#mobBox").hidden = !(r.on && mobUrl);
  $("#mobWarn").hidden = !r.warn; $("#mobWarn").textContent = r.warn || "";
  if (r.on && mobUrl && $("#mobQr").dataset.v !== mobUrl) { const q = qrcode(0, "M"); q.addData(mobUrl); q.make(); $("#mobQr").innerHTML = q.createImgTag(4, 2); $("#mobQr").dataset.v = mobUrl; }
  mobArm = false; $("#mobRotate").textContent = t("mob_rotate");
}
async function loadMobile() { try { paintMobile(await api("/api/mobile")); } catch {} }
$("#mobSw").addEventListener("change", async (e) => {
  try { const r = await api("/api/mobile", { on: e.target.checked }); paintMobile(r); toast(t(r.on ? "mob_on" : "mob_off")); }
  catch (err) { toast(err.message, true); e.target.checked = !e.target.checked; }
});
$("#mobCopy").addEventListener("click", () => mobUrl && navigator.clipboard.writeText(mobUrl).then(() => toast(t("copied"))));
$("#mobRotate").addEventListener("click", async () => {
  if (!mobArm) { mobArm = true; $("#mobRotate").textContent = t("mob_rotate2"); return; }
  try { paintMobile(await api("/api/mobile", { rotate: true })); toast(t("mob_rotated")); } catch (err) { toast(err.message, true); }
});
function paintTheme() {
  const dark = document.documentElement.dataset.theme === "dark";
  $("#themeBtn").querySelector("svg").outerHTML = ic(dark ? "sun" : "moon");
  $("#themeTxt").textContent = dark ? t("theme_light") : t("theme_dark");
}
$("#themeBtn").addEventListener("click", () => {
  const dark = document.documentElement.dataset.theme !== "dark";
  if (dark) document.documentElement.dataset.theme = "dark"; else delete document.documentElement.dataset.theme;
  try { localStorage.setItem("rd.theme", dark ? "dark" : "light"); } catch {}
  paintTheme();
});
paintTheme();
$("#setForm").addEventListener("submit", (e) => e.preventDefault());
$("#lineSave").addEventListener("click", async () => {
  try { settings = await api("/api/settings", { token: $("#lineToken").value.trim(), to: $("#lineTo").value.trim() }); $("#lineToken").value = settings.lineToken || ""; toast(t("saved")); }
  catch (e) { toast(e.message, true); }
});
$("#lineTest").addEventListener("click", async () => {
  try { settings = await api("/api/settings", { token: $("#lineToken").value.trim(), to: $("#lineTo").value.trim() }); await api("/api/linetest", {}); toast(t("line_ok")); }
  catch (e) { toast(e.message, true); }
});
function paintTsOA() {
  const on = !!settings.tsOset; $("#tsOid").value = settings.tsOid || ""; $("#tsOsec").value = on ? "••••••••" : "";
  $("#tsoaSt").className = "wchip " + (on ? "ok" : ""); $("#tsoaSt").textContent = on ? "ใช้งานอยู่" : "ยังไม่ได้ตั้ง";
  $("#tsoClear").hidden = !on; $("#instKeyFld").classList.toggle("dim", on); $("#instKey").disabled = on; $$('#vSet [data-open="ts-keys"]').forEach((x) => (x.hidden = on));
  $("#instKey").placeholder = on ? "ไม่ต้องใส่ — แอปสร้างให้เอง" : "tskey-auth-…";
}
$("#tsoSave").addEventListener("click", async () => {
  const b = $("#tsoSave"); b.disabled = true; b.textContent = "กำลังตรวจ…";
  try { await api("/api/installer", { oAuthID: $("#tsOid").value.trim(), oAuthSecret: $("#tsOsec").value.trim() }); settings = await api("/api/settings"); paintTsOA(); toast("เชื่อม Tailscale สำเร็จ · ต่อไปแอปจะสร้างกุญแจให้เอง"); }
  catch (e) { toast(e.message, true); }
  b.disabled = false; b.textContent = "ตรวจแล้วบันทึก";
});
$("#tsoClear").addEventListener("click", async () => { try { await api("/api/installer", { oAuthClear: true }); settings = await api("/api/settings"); paintTsOA(); } catch (e) { toast(e.message, true); } });
$("#instMake").addEventListener("click", async () => {
  const b = $("#instMake"); b.disabled = true;
  try {
    const r = await api("/api/installer", { authKey: $("#instKey").value.trim(), password: $("#instPw").value.trim() });
    try { settings = await api("/api/settings"); $("#instKey").value = settings.instKey || ""; $("#instPw").value = settings.instPw || ""; $("#instSaved").hidden = !settings.instKey; } catch {}
    const box = $("#instResult"); box.hidden = false;
    box.innerHTML = t("inst_done", esc(r.dir)) + (r.minted ? `<p class="fine ok-t" style="margin:6px 0 0">${ic("check")} สร้างกุญแจใหม่ให้แล้ว · ไฟล์นี้ลงเครื่องลูกได้ถึง <b>${new Date(r.keyExp).toLocaleDateString("th-TH", { day: "numeric", month: "short", year: "numeric" })}</b> (หลังจากนั้นกดสร้างไฟล์ใหม่ เครื่องที่ลงไปแล้วไม่กระทบ)</p>` : "") + `<div class="line" style="margin-top:8px"><button class="ghost" type="button" id="instOpen">${t("open_folder")}</button></div>`;
    $("#instOpen").addEventListener("click", () => api("/api/open", { what: "downloads" }));
  } catch (e) { toast(e.message, true); }
  b.disabled = false;
});
// ---------- ประวัติการรีโมท ----------
let hist = [], histArm = false;
const pad = (n) => String(n).padStart(2, "0");
const fmtWhen = (iso) => { const d = new Date(iso); return `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear() + (lang === "th" ? 543 : 0)} ${pad(d.getHours())}:${pad(d.getMinutes())}`; };
function fmtDur(h) {
  if (!h.done) return t("dur_run");
  if (h.dur < 0) return t("dur_na");
  if (h.dur === 0) return t("dur_fail");
  const m = Math.max(1, Math.round(h.dur / 60));
  return m < 60 ? `${m} ${lang === "th" ? "นาที" : "min"}` : `${Math.floor(m / 60)} ${lang === "th" ? "ชม." : "h"} ${m % 60} ${lang === "th" ? "นาที" : "min"}`;
}
function renderHist() {
  const q = $("#histSearch").value.trim().toLowerCase();
  const rows = hist.filter((h) => !q || `${h.name} ${h.target} ${h.group} ${h.note || ""}`.toLowerCase().includes(q));
  $("#histCount").textContent = t("n_hist", rows.length);
  $("#histBody").innerHTML = rows.length ? rows.map((h) => `<tr><td class="mono">${fmtWhen(h.at)}</td><td><b>${esc(h.name || h.target)}</b>${h.name ? `<small class="mono">${esc(h.target)}</small>` : ""}${h.note ? `<div class="hnote">${esc(h.note)}</div>` : ""}</td><td>${esc(h.group || "—")}</td><td>${t(h.via === "vpn" ? "via_vpn" : "via_id")}</td><td class="num">${fmtDur(h)}</td></tr>`).join("")
    : `<tr><td colspan="5" class="empty">${t("hist_empty")}</td></tr>`;
}
async function loadHist() { try { hist = await api("/api/history"); renderHist(); } catch (e) { toast(e.message, true); } }
function saveFile(name, text, type) {
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([text], { type })); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const stamp = () => { const d = new Date(); return `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(d.getHours())}${pad(d.getMinutes())}`; };
$("#histBtn").addEventListener("click", () => { histArm = false; $("#histClear").textContent = t("hist_clear"); $("#histSearch").value = ""; $("#histDlg").showModal(); loadHist(); });
$("#histSearch").addEventListener("input", renderHist);
$("#histCsv").addEventListener("click", () => {
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [[t("h_when"), t("h_device"), "IP / ID", t("h_group"), t("h_via"), t("h_dur"), t("wl_col")].map(cell).join(",")];
  for (const h of hist) lines.push([fmtWhen(h.at), h.name || h.target, h.target, h.group || "", t(h.via === "vpn" ? "via_vpn" : "via_id"), fmtDur(h), h.note || ""].map(cell).join(","));
  saveFile(`RemoteDesk-history-${stamp()}.csv`, "\ufeff" + lines.join("\r\n"), "text/csv;charset=utf-8");
});
$("#histClear").addEventListener("click", async () => {
  if (!histArm) { histArm = true; $("#histClear").textContent = t("hist_clear2"); return; }
  try { hist = await api("/api/history", { clear: true }); renderHist(); toast(t("hist_cleared")); } catch (e) { toast(e.message, true); }
  histArm = false; $("#histClear").textContent = t("hist_clear");
});
setInterval(() => { if ($("#histDlg").open && hist.some((h) => !h.done)) loadHist(); }, 15000);

// ---------- สำรอง / ย้ายค่าตั้ง ----------
let bkPending = null;
$("#bkExport").addEventListener("click", async () => {
  try { const b = await api("/api/backup"); saveFile(`RemoteDesk-backup-${stamp()}.json`, JSON.stringify(b, null, 2), "application/json"); toast(t("bk_saved")); }
  catch (e) { toast(e.message, true); }
});
$("#bkImport").addEventListener("click", () => { $("#bkFile").value = ""; $("#bkFile").click(); });
$("#bkFile").addEventListener("change", async () => {
  const f = $("#bkFile").files[0]; if (!f) return;
  try { bkPending = JSON.parse(await f.text()); if (bkPending.app !== "RemoteDesk") throw 0; }
  catch { bkPending = null; return toast(t("bk_bad"), true); }
  const box = $("#bkConfirm"); box.hidden = false;
  box.innerHTML = t("bk_confirm", (bkPending.groups || []).length, Object.keys(bkPending.labels || {}).length, bkPending.exported ? fmtWhen(bkPending.exported) : "—")
    + `<div class="line end" style="margin-top:8px"><button class="ghost" type="button" id="bkNo">${t("cancel")}</button><button class="primary" type="button" id="bkYes">${t("bk_do")}</button></div>`;
  $("#bkNo").addEventListener("click", () => { bkPending = null; box.hidden = true; });
  $("#bkYes").addEventListener("click", async () => {
    try {
      const r = await api("/api/backup", bkPending); bkPending = null; box.hidden = true;
      toast(t("bk_done", r.groups, r.labels));
      try { settings = await api("/api/settings"); } catch {}
      await loadPeers();
      if (sel && !groups.some((g) => g.id === sel)) { sel = ""; lsSet("rd.sel", ""); await loadPeers(); }
    } catch (e) { toast(e.message, true); }
  });
});

$("#editReset").addEventListener("click", () => { $("#editName").value = ""; });
$("#peerReload").addEventListener("click", () => { loadPeers(); refresh(); });
// ---------- อัปเดตอัตโนมัติ ----------
let updInfo = null, updArm = false;
async function checkUpdate() {
  try { updInfo = await api("/api/update"); } catch { return; }
  const b = $("#updBtn");
  b.hidden = !updInfo.available; updArm = false;
  if (updInfo.available) { b.textContent = t("upd_btn", updInfo.latest); b.title = updInfo.notes || ""; }
}
setInterval(checkUpdate, 6 * 3600 * 1000);
$("#updBtn").addEventListener("click", async () => {
  const b = $("#updBtn");
  b.disabled = true; b.textContent = t("upd_doing");
  try {
    await api("/api/update", { apply: true });
    document.body.innerHTML = `<div class="bye"><b>RemoteDesk v${esc(updInfo.latest)}</b><p>${t("upd_done")}</p></div>`;
  } catch (e) { toast(e.message, true); b.disabled = false; updArm = false; b.textContent = t("upd_btn", updInfo.latest); }
});

// ---------- มุมมอง: งานวันนี้ / ใบงาน / เครื่อง ----------
let curView = ls("rd.view2", "today"), tks = [], tkSel = "";
if (curView === "tickets") curView = "today";
function setView(v) {
  if (!["today", "fleet", "net", "mk", "tools", "set"].includes(v)) v = "today";
  if (v !== curView) netAnimated = false;
  curView = v; lsSet("rd.view2", v);
  $("#vToday").hidden = v !== "today"; $("#vFleet").hidden = v !== "fleet"; $("#vNet").hidden = v !== "net";
  $("#vMk").hidden = v !== "mk"; $("#vTools").hidden = v !== "tools"; $("#vSet").hidden = v !== "set";
  $$("#mainNav [data-v]").forEach((b) => b.classList.toggle("on", b.dataset.v === v && !(v === "fleet" && sel)));
  renderTree();
  if (v === "today") renderToday(); else if (v === "net") renderNet(); else if (v === "mk") mkRender(); else if (v === "tools") paintTools(); else if (v === "set") openSettings(); else renderPeers();
}
$("#mainNav").addEventListener("click", (e) => { const b = e.target.closest("[data-v]"); if (!b) return; if (b.dataset.v === "fleet") { sel = ""; lsSet("rd.sel", sel); } setView(b.dataset.v); });
const peerBy = (ip) => peers.find((p) => p.ip === ip);
const tkDev = (k) => { const p = peerBy(k.ip); return p ? disp(p) : k.host || k.ip || "—"; };
const tkSite = (k) => { const p = peerBy(k.ip); return p ? pathOf(grpOf(p)).map((g) => g.name).join(" / ") : ""; };
const tkMin = (k) => (k.sessions || []).reduce((a, id) => { const h = (hist || []).find((x) => x.id === id); return a + (h && h.dur > 0 ? h.dur : 0); }, 0) / 60;
// เรื่องที่ลูกค้าแจ้ง (จากปุ่ม "แจ้งปัญหาคอม" / กดแก้เองแล้วไม่หาย) ที่ยังไม่ได้กด "แก้แล้ว"
const openReq = () => tks.filter((x) => x.status !== "done" && (x.source === "help" || x.source === "fix"));
function renderNav() {
  const need = peers.filter(needCare).length;
  $("#nbToday").textContent = need || ""; $("#nbToday").className = "nb" + (need ? " bad" : "");
  $("#nbFleet").textContent = peers.length || "";
}
async function loadTickets() {
  try { [tks, hist] = await Promise.all([api("/api/tickets"), api("/api/history")]); } catch { return; }
  renderNav();
  if (curView === "today") renderToday();
  if ($("#reqDlg").open) renderTicket();
}
// ---------- ภาพรวม + แดชบอร์ด ----------
const ISSUES = [["eos", "is_eos"], ["actwin", "is_actwin"], ["actoff", "is_actoff"], ["actexp", "is_actexp"], ["crack", "is_crack"], ["patch", "is_patch"], ["pupd", "is_pupd"], ["av", "is_av"], ["disk", "is_disk"], ["off", "is_off"], ["printer", "is_pr"], ["rtool", "is_rtool"]];
function issuesOf(p) {
  const c = new Set(warnsOf(p).map((w) => w.c));
  const d = inv[p.ip];
  if (d && d.dev && arr(d.dev.printers).some((x) => !isVirtualPr(x) && prState(x)[0] === "bad")) c.add("printer");
  return c;
}
const needCare = (p) => issuesOf(p).size > 0;
const stateOf = (p) => (!p.online ? "off" : needCare(p) ? "warn" : "ok");
const hbar = (lab, n, max, cls, drill) => `<${drill && n ? `button type="button" data-drill="${esc(drill)}"` : "div"} class="hb ${n ? "" : "z"}"><span>${esc(lab)}</span><span class="tr"><i class="${cls || ""}" style="width:${max ? (n / max) * 100 : 0}%"></i></span><b>${n}</b></${drill && n ? "button" : "div"}>`;
function renderDash() {
  renderOvStat(); renderTodo(); renderOvNet();
  // รีโมท 14 วัน
  const days = [...Array(14)].map((_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - 13 + i); return d; });
  const by = days.map((d) => { const l = (hist || []).filter((h) => new Date(h.at).toDateString() === d.toDateString()); return { d, n: l.length, m: Math.round(l.reduce((a, h) => a + (h.dur > 0 ? h.dur : 0), 0) / 60) }; });
  const tot = by.reduce((a, x) => a + x.n, 0), totM = by.reduce((a, x) => a + x.m, 0), vmax = Math.max(4, ...by.map((x) => x.n));
  const remote = `<div class="dhero"><b>${tot}</b><span>${t("ds_rm_sum", totM, by[13].n)}</span></div>
    <div class="vb"><span class="gl" style="bottom:100%">${vmax}</span><span class="gl" style="bottom:50%">${Math.round(vmax / 2)}</span>${by.map((x, i) => `<div class="c ${i === 13 ? "t" : ""}" tabindex="0" role="img" aria-label="${esc(t("ds_rm_tip", x.d.getDate(), x.n, x.m))}"><span class="tt">${esc(t("ds_rm_tip", x.d.getDate(), x.n, x.m))}</span><i style="height:${(x.n / vmax) * 100}%"></i></div>`).join("")}</div>
    <div class="vx">${by.map((x) => `<span>${x.d.getDate()}</span>`).join("")}</div>`;
  $("#ovRemote").innerHTML = remote;
  // Windows
  const wv = {};
  peers.forEach((p) => { const d = inv[p.ip]; const k = d ? winShort(d) || "—" : p.os === "windows" ? "" : null; if (k === null) return; wv[k] = (wv[k] || 0) + 1; });
  const wmax = Math.max(1, ...Object.values(wv));
  const eosK = new Set(peers.filter((p) => issuesOf(p).has("eos")).map((p) => winShort(inv[p.ip])));
  const win = Object.entries(wv).sort((a, b) => (a[0] === "") - (b[0] === "") || b[1] - a[1]).map(([k, v]) => hbar(k || t("ds_nodata"), v, wmax, k === "" ? "nodata" : eosK.has(k) ? "bad" : "", "win:" + k)).join("") || `<p class="fine">${t("ds_nodata")}</p>`;
  // ปริ้นเตอร์
  let pr = 0, prOk = 0;
  peers.map((p) => inv[p.ip]).forEach((d) => { if (!d || !d.dev) return; arr(d.dev.printers).filter((x) => !isVirtualPr(x)).forEach((x) => { pr++; if (prState(x)[0] !== "bad") prOk++; }); });
  const prB = pr ? `<div class="dhero"><b>${prOk}/${pr}</b><span>${t("ds_pr_ok")}</span></div>${pr - prOk ? `<button type="button" class="linkrow bad-t" data-drill="issue:printer">${t("ds_pr_bad2", pr - prOk)} ›</button>` : ""}<button type="button" class="linkrow" data-drill="printers">${t("ds_pr_all")} ›</button>` : `<div class="dhero"><b>—</b><span>${t("ds_dev_wait")}</span></div>`;
  // ดิสก์ใกล้เต็ม: เรียงจากเหลือน้อยสุด
  const disks = peers.map((p) => ({ p, d: inv[p.ip] })).filter((x) => x.d && x.d.diskGB > 0).map((x) => ({ ...x, pct: Math.round((x.d.diskFreeGB / x.d.diskGB) * 100) })).sort((a, b) => a.pct - b.pct).slice(0, 5);
  const diskB = disks.length ? disks.map((x) => { const cls = x.pct < 10 ? "bad" : x.pct < 20 ? "warn" : ""; return `<button type="button" class="mrow" data-oi="${esc(x.p.ip)}"><span class="mn">${esc(disp(x.p))}</span><span class="tr"><i class="${cls}" style="width:${100 - x.pct}%"></i></span><span class="mv ${cls}">${t("ds_free", x.d.diskFreeGB, x.pct)}</span></button>`; }).join("") : `<p class="fine">${t("ds_nodata")}</p>`;
  // ไม่ได้รีสตาร์ท / ไม่ได้อัปเดตนาน: เรียงจากนานสุด
  const age = (iso) => (iso ? Math.floor((Date.now() - new Date(iso)) / DAY) : -1);
  const ups = peers.map((p) => ({ p, d: inv[p.ip] })).filter((x) => x.d).map((x) => ({ ...x, boot: age(x.d.lastBoot), patch: age(x.d.lastPatch) })).sort((a, b) => Math.max(b.boot, b.patch / 1.5) - Math.max(a.boot, a.patch / 1.5)).slice(0, 5);
  const upB = ups.length ? ups.map((x) => { const bc = x.boot >= 30 ? "warn" : "", pc = x.patch >= 90 ? "bad" : x.patch >= 45 ? "warn" : "";
    return `<button type="button" class="mrow two" data-oi="${esc(x.p.ip)}"><span class="mn">${esc(disp(x.p))}</span><span class="mv ${bc}">${x.boot >= 0 ? t("ds_boot", x.boot) : "—"}</span><span class="mv ${pc}">${x.patch >= 0 ? t("ds_patch", x.patch) : t("ds_patch_na")}</span></button>`; }).join("") : `<p class="fine">${t("ds_nodata")}</p>`;
  // การ Activate + รายชื่อเครื่องที่มีปัญหา
  const actP = peers.map((p) => ({ p, a: actOf(inv[p.ip]) })).filter((x) => x.a), acts = actP.map((x) => x.a);
  const wOk = acts.filter((a) => a.win === "ok").length, wNo = acts.filter((a) => a.win === "no").length;
  const oHas = acts.filter((a) => a.office !== "none"), oOk = oHas.filter((a) => a.office === "ok" || a.office === "m365" || a.office === "hook").length, oNo = oHas.filter((a) => a.office === "no").length;
  const probs = [];
  actP.forEach(({ p, a }) => {
    if (a.win === "no") probs.push({ p, lv: "bad", k: t("w_actwin") + (a.wDays > 0 ? ` · ${t("act_grace", a.wDays)}` : "") });
    else if (actLv(a.win, a.wDays)) probs.push({ p, lv: actLv(a.win, a.wDays), k: t("w_actexp", "Windows", a.wDays) });
    if (a.office === "no") probs.push({ p, lv: "bad", k: t("w_actoff") + (a.oDays > 0 ? ` · ${t("act_grace", a.oDays)}` : "") });
    else if (actLv(a.office, a.oDays)) probs.push({ p, lv: actLv(a.office, a.oDays), k: t("w_actexp", "Office", a.oDays) });
  });
  const expN = actP.filter(({ a }) => (a.win === "ok" && actLv(a.win, a.wDays)) || (a.office === "ok" && actLv(a.office, a.oDays))).length;
  const actB = acts.length ? `${hbar(t("ds_act_win", wOk, acts.length), wNo, acts.length, "bad", "issue:actwin").replace('class="hb z"', 'class="hb"')}${hbar(t("ds_act_off", oOk, oHas.length), oNo, Math.max(1, oHas.length), "bad", "issue:actoff").replace('class="hb z"', 'class="hb"')}`
    + (probs.length ? "" : `<p class="fine">${t("ds_act_ok")}</p>`)
    + (expN ? `<button type="button" class="linkrow warn-t" data-drill="issue:actexp">${t("ds_act_exp", expN)} ›</button>` : "") : `<div class="dhero"><b>—</b><span>${t("ds_dev_wait")}</span></div>`;
  const cell = (icn, cls, title, hint, body) => `<div class="hcell"><h4><span class="ib ${cls}">${ic(icn)}</span><span>${title}</span>${hint ? `<small>${hint}</small>` : ""}</h4>${body}</div>`;
  $("#dash2").innerHTML = cell("monitor", "acc", "Windows", "", win) + cell("shield", "warn", t("ds_act"), "", actB) + cell("printer", "bad", t("ds_pr"), "", prB) + cell("drive", "acc", t("ds_disk"), t("ds_disk_h"), diskB) + cell("refresh", "warn", t("ds_up"), "", upB);
}
// แถบสถานะบนสุด
function renderOvStat() {
  const n = peers.length, st = { ok: 0, warn: 0, off: 0 };
  peers.forEach((p) => st[stateOf(p)]++);
  const off30 = peers.filter((p) => !p.online && p.lastSeen && Date.now() - new Date(p.lastSeen) >= 30 * DAY).length;
  const warnP = peers.filter((p) => stateOf(p) === "warn");
  const down = omDown(), omSet = !!(om && om.email);
  const day = new Date().toDateString(), todayH = (hist || []).filter((x) => new Date(x.at).toDateString() === day);
  const tm = Math.round(todayH.reduce((a, x) => a + (x.dur > 0 ? x.dur : 0), 0) / 60), unlog = todayH.filter((x) => !x.note).length;
  const seg = (k, c, d) => (st[k] ? `<i style="flex:${st[k]};background:${c};animation-delay:${d}s"></i>` : "");
  const sc = (attr, cls, icn, icls, lab, num, desc) => `<button type="button" class="sc ${cls}" ${attr}><span class="top"><span class="ib ${icls}">${ic(icn)}</span>${lab}</span><b class="n">${num}</b><span class="d">${desc}</span></button>`;
  $("#ovStat").innerHTML = `<div class="sc first"><span class="top"><span class="ib acc">${ic("monitor")}</span>${t("st_usable")}</span><b class="n">${st.ok + st.warn}<small>${t("st_of", n)}</small></b>
      <span class="seg" role="img" aria-label="${esc(`${t("ds_ok")} ${st.ok}, ${t("ds_warn")} ${st.warn}, ${t("ds_off")} ${st.off}`)}">${seg("ok", "var(--ok)", 0)}${seg("warn", "var(--warn)", 0.08)}${seg("off", "var(--line2)", 0.16)}${n ? "" : `<i style="flex:1;background:var(--line2)"></i>`}</span>
      <span class="slg"><button type="button" data-fl="on"><i style="background:var(--ok)"></i>${t("ds_ok_s")} ${st.ok}</button><button type="button" data-fl="warn"><i style="background:var(--warn)"></i>${t("i_warn")} ${st.warn}</button><button type="button" data-fl="off"><i style="background:var(--line2)"></i>${t("ds_off")} ${st.off}</button></span></div>`
    + sc('data-fl="warn"', st.warn ? "hotw" : "", "alert", "warn", t("st_warn"), `<span class="${st.warn ? "warn-t" : ""}">${st.warn}</span>`, esc(warnP.slice(0, 3).map(disp).join(" · ") || t("st_none")))
    + sc('data-fl="off"', off30 ? "hot" : "", "power", "bad", t("st_off"), `<span class="${st.off ? "bad-t" : ""}">${st.off}</span>`, t("st_off30", off30))
    + sc('data-gonet="1"', down.length ? "hot" : "", "wifi", down.length ? "bad" : "acc", t("st_net"), omSet ? `<span class="${down.length ? "bad-t" : ""}">${down.length}</span>` : "—", esc(!omSet ? t("st_net_none") : down.length ? down.slice(0, 2).map((d) => d.name + (d.site ? " · " + d.site : "")).join(", ") : t("st_net_ok")))
    + sc('data-rmall="1"', "", "clock", "acc", t("st_rm"), todayH.length, t("st_rm_d", tm, unlog));
}
// ต้องจัดการ: รายการเดียว กรองด้วยป้ายในที่
let ovCf = "";
// ไม่แจ้ง ohook (ข้อมูลเก่าที่ส่งมาก่อนเลิกตรวจ)
// ลำดับคงที่เมื่อชื่อซ้ำ (ไม่สลับไปมาตอนรีเฟรช)
function ipCmp(a, b) { return String(a.ip || "").localeCompare(String(b.ip || ""), undefined, { numeric: true }); }
function crackOf(d) { return (d.crack || []).filter((c) => !/ohook/i.test(c)); }
const ISS_LV = { eos: "bad", actwin: "bad", actoff: "bad", crack: "bad", av: "bad", rtool: "mid", pupd: "mid" };
function todoTags(p) {
  const tg = warnsOf(p).map((w) => [w.lv === "bad" ? "bad" : "mid", w.k]);
  const d = inv[p.ip];
  if (d && d.dev) arr(d.dev.printers).filter((x) => !isVirtualPr(x) && prState(x)[0] === "bad").forEach((x) => tg.push(["mid", `${x.name}: ${prState(x)[1]}`]));
  if (needsSetup(p)) tg.push(["act", t("w_setup_s")]);
  return tg;
}
function renderTodo() {
  const all = peers.filter(needCare);
  const cnt = Object.fromEntries(ISSUES.map(([k]) => [k, 0]));
  all.forEach((p) => issuesOf(p).forEach((c) => { if (c in cnt) cnt[c]++; }));
  if (ovCf && !cnt[ovCf]) ovCf = "";
  $("#ovChips").innerHTML = `<button type="button" class="chip ${ovCf ? "" : "on"}" data-cf="">${t("ov_all_c")} <b>${all.length}</b></button>`
    + ISSUES.filter(([k]) => cnt[k]).sort((a, b) => cnt[b[0]] - cnt[a[0]]).map(([k, l]) => `<button type="button" class="chip ${ovCf === k ? "on" : ""}" data-cf="${k}" title="${esc(t(l))}"><i class="${ISS_LV[k] || "mid"}"></i>${esc((t("ovc") || {})[k] || t(l))} <b>${cnt[k]}</b></button>`).join("");
  const lvOf = (p) => (warnsOf(p).some((w) => w.lv === "bad") ? "bad" : issuesOf(p).size ? "warn" : "mid");
  const rank = (p) => ({ bad: 0, warn: 1, mid: 2 })[lvOf(p)] + (p.online ? 0 : 3);
  const l = all.filter((p) => !ovCf || issuesOf(p).has(ovCf)).sort((a, b) => rank(a) - rank(b) || disp(a).localeCompare(disp(b)) || ipCmp(a, b));
  $("#ovTodoN").textContent = l.length; $("#ovTodoN").className = "cnt" + (l.length ? " bad" : "");
  $("#ovTodoSub").textContent = t("ov_todo_sub", l.filter((p) => p.online).length, l.filter((p) => !p.online).length);
  $("#ovTodo").innerHTML = l.length ? l.map((p) => {
    const tg = todoTags(p), d = inv[p.ip], site = pathOf(grpOf(p)).map((g) => g.name).join(" / ") || t("ungrouped");
    const tag = ([c, k]) => `<span class="wchip ${c}" title="${esc(k)}">${esc(k)}</span>`;
    return `<div class="trow" style="--sev:var(--${{ bad: "bad", warn: "warn", mid: "line2" }[lvOf(p)]})" tabindex="0" data-tr="${esc(p.ip)}">
      <span class="av">${ic("monitor")}<b class="${p.online ? "on" : ""}"></b></span>
      <div class="nm"><b>${esc(disp(p))}</b>${mgTag(p)}<small>${esc(site)} · <span class="mono">${esc(p.ip)}</span></small></div>
      <div class="probs">${tg.slice(0, 2).map(tag).join("")}${tg.length > 2 ? `<span class="wchip more" title="${esc(tg.slice(2).map((x) => x[1]).join("\n"))}">${t("ov_more", tg.length - 2)}</span>` : ""}</div>
      <span class="when ${p.online ? "fine" : offCls(p)}">${p.online ? t("ov_online") : p.lastSeen ? ago(p.lastSeen) : "—"}</span>
      <div class="go">${goSplit(p, "ghost")}</div>
    </div>`; }).join("")
    : `<div class="empty-q">${ic("check")}<b>${t(all.length ? "ov_none_f" : "ov_none")}</b></div>`;
}
const offDays = (p) => (!p.online && p.lastSeen ? Math.floor((Date.now() - new Date(p.lastSeen)) / DAY) : 0);
const offCls = (p) => { const n = offDays(p); return n >= 30 ? "off-red" : n >= 7 ? "off-org" : "fine"; };
function ovRow(p) {
  const d = inv[p.ip], w = warnsOf(p);
  const stc = w.length ? `<span class="wchip ${w[0].lv}" title="${esc(w.map((x) => x.k).join(" · "))}">${esc(w[0].k)}</span>${w.length > 1 ? `<span class="wchip mid">+${w.length - 1}</span>` : ""}` : needsSetup(p) ? `<span class="wchip act">${t("w_setup_s")}</span>` : `<span class="wchip ok">${t("ds_ok_s")}</span>`;
  return `<tr class="${p.online ? "" : "off"}" data-info="${esc(p.ip)}"><td><div class="tname"><span class="sdot ${p.online ? "on" : ""}"></span><div><b>${esc(disp(p))}</b>${mgTag(p)}<small class="mono">${esc(p.ip)}</small></div></div></td>
    <td>${esc(d && d.user ? String(d.user).split("\\").pop() : "—")}<small>${esc(d ? modelOf(d) : "")}</small></td><td>${stc}</td>
    <td class="nowrap ${offCls(p)}">${p.online ? `<span class="fine">${t("ov_online")}</span>` : p.lastSeen ? ago(p.lastSeen) : "—"}</td>
    <td class="tact">${goSplit(p, p.online ? "primary" : "ghost")}</td></tr>`;
}
function renderOvTable() {
  const q = ($("#ovSearch").value || "").toLowerCase();
  const match = (p) => { if (!q) return true; const d = inv[p.ip] || {}; return [disp(p), p.name, p.ip, d.user, d.model, d.serial].some((v) => String(v || "").toLowerCase().includes(q)); };
  const rank = (p) => (warnsOf(p).some((w) => w.lv === "bad") ? 0 : warnsOf(p).length ? 1 : 2) + (p.online ? 0 : 3);
  const sort = (l) => [...l].sort((a, b) => rank(a) - rank(b) || disp(a).localeCompare(disp(b)) || ipCmp(a, b));
  const secs = groups.filter((g) => !g.parent).map((g) => ({ g, ps: peers.filter((p) => subtree(g.id).has(grpOf(p))) }));
  const un = peers.filter((p) => !grpOf(p)); if (un.length) secs.push({ g: null, ps: un });
  let rows = "";
  for (const { g, ps } of secs) {
    const l = sort(ps.filter(match)); if (q && !l.length) continue;
    rows += `<tr class="siteh"><td colspan="5"><button type="button" data-site="${g ? esc(g.id) : "__none__"}"><i style="background:${esc((g && gColor(g.id)) || "var(--t4)")}"></i>${esc(g ? g.name : t("ungrouped"))}</button><span class="mono">${l.length ? t("n_grp", l.filter((p) => p.online).length, l.length) : t("ds_nopc")}</span>${g && (g.contact || g.phone) ? `<span>${esc([g.contact, g.phone].filter(Boolean).join(" · "))}</span>` : ""}</td></tr>` + l.map(ovRow).join("");
  }
  $("#ovTable").innerHTML = rows ? `<table class="ptable ovt"><thead><tr><th>${t("h_device")}</th><th>${t("ov_user")}</th><th>${t("h_status")}</th><th>${t("ov_seen")}</th><th></th></tr></thead><tbody>${rows}</tbody></table>` : `<div class="empty-q"><b>${t(peers.length ? "no_match" : "no_peers")}</b></div>`;
}
function renderReq() {
  const l = openReq().sort((a, b) => b.seq - a.seq);
  $("#reqN").textContent = l.length || "";
  $("#reqList").innerHTML = l.length ? l.slice(0, 8).map((k) => { const p = peerBy(k.ip), a = k.ai, c = a && a.causes && a.causes[0];
    const aiL = c ? `${c.title}${a.selfFix && FIX_NAME[a.selfFix] ? ` — ${t("req_self", t(FIX_NAME[a.selfFix]))}` : ""}` : aiBusy(a) ? t("ai_busy") : "";
    return `<div class="req" data-req="${esc(k.id)}"><div class="h"><span class="sdot ${p && p.online ? "on" : ""}"></span><b>${esc(tkDev(k))}</b>${k.source === "fix" ? `<span class="wchip mid">${t("req_fix")}</span>` : ""}<time class="mono">${new Date(k.created).toDateString() === new Date().toDateString() ? fmtWhen(k.created).slice(-5) : fmtWhen(k.created).slice(0, 5) + " " + fmtWhen(k.created).slice(-5)}</time></div>
      <p>${esc(k.title)}</p>${aiL ? `<div class="ai1"><span class="spark">✦</span>${esc(aiL)}</div>` : ""}
      <div class="a">${p ? `<button class="primary sm" type="button" data-rq-go="${esc(k.id)}" ${p.online ? "" : "disabled"}>${t("remote")}</button><button class="claude sm" type="button" data-rq-cc="${esc(k.id)}"><span class="spark">✦</span>${t("cc_btn")}</button>` : ""}<span class="sp"></span><button class="ghost sm" type="button" data-rq-done="${esc(k.id)}">${ic("check")}${t("req_done")}</button></div></div>`; }).join("")
    : `<div class="empty-q">${ic("check")}<b>${t("req_none")}</b><span class="fine">${t("req_none_h")}</span></div>`;
}
function renderRecent() {
  const day = new Date().toDateString(), todayH = (hist || []).filter((x) => new Date(x.at).toDateString() === day);
  $("#recentSub").textContent = t("rc_sub", todayH.length, Math.round(todayH.reduce((a, x) => a + (x.dur > 0 ? x.dur : 0), 0) / 60));
  // รวมรีโมทเครื่องเดิมติดกันภายใน 30 นาที
  const groupsH = [];
  for (const h of (hist || []).slice(0, 60)) { const g = groupsH[groupsH.length - 1]; if (g && g.target === h.target && new Date(g.first) - new Date(h.at) < 30 * 60000) { g.items.push(h); g.first = h.at; } else groupsH.push({ target: h.target, name: h.name, last: h.at, first: h.at, items: [h] }); }
  $("#recent").innerHTML = groupsH.length ? groupsH.slice(0, 6).map((g) => { const m = Math.round(g.items.reduce((a, x) => a + (x.dur > 0 ? x.dur : 0), 0) / 60), note = g.items.find((x) => x.note), today = new Date(g.last).toDateString() === day;
    return `<div class="r1"><time class="mono">${today ? fmtWhen(g.last).slice(-5) : fmtWhen(g.last).slice(0, 5)}</time><span class="nd ${note ? "done" : ""}"></span><div><b>${esc(g.name || g.target)}</b>${g.items.length > 1 ? ` <span class="x">×${g.items.length}</span>` : ""}<small>${esc([g.items.length > 1 ? `${fmtWhen(g.first).slice(-5)}–${fmtWhen(g.last).slice(-5)}` : "", m ? t("rc_min", m) : "", note ? note.note : t("no_note")].filter(Boolean).join(" · "))}</small></div>${note ? "" : `<button type="button" class="link" data-wl="${g.items[0].id}" data-wln="${esc(g.name || g.target)}">${t("rc_add")}</button>`}</div>`; }).join("")
    : `<div class="empty-q"><b>${t("no_work")}</b></div>`;
}
function renderToday() {
  $("#todaySub").textContent = t("ov_sub", new Date().toLocaleDateString(lang === "th" ? "th-TH" : "en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" }), new Date().toLocaleTimeString(lang === "th" ? "th-TH" : "en-GB", { hour: "2-digit", minute: "2-digit" }));
  renderDash(); renderOvTable(); renderRecent(); $("#ovAllN").textContent = peers.length || "";
}
$("#ovSearch").addEventListener("input", renderOvTable);
// กดบรรทัดในแดชบอร์ด → รายชื่อเครื่องที่เกี่ยวข้อง
function openDrill(key) {
  const [kind, arg] = key.split(/:(.*)/s);
  let title = "", rows = [];
  if (kind === "issue") {
    title = t((ISSUES.find((x) => x[0] === arg) || [])[1] || "ds_issues");
    rows = peers.filter((p) => issuesOf(p).has(arg)).map((p) => ({ p, d: arg === "printer" ? arr(((inv[p.ip] || {}).dev || {}).printers).filter((x) => !isVirtualPr(x) && prState(x)[0] === "bad").map((x) => `${x.name}: ${prState(x)[1]}`) : warnsOf(p).filter((w) => w.c === arg).map((w) => w.k), tab: arg === "printer" ? "dev" : "sys" }));
  } else if (kind === "win") {
    title = arg || t("ds_nodata");
    rows = peers.filter((p) => { const d = inv[p.ip]; return d ? winShort(d) === arg : arg === "" && p.os === "windows"; }).map((p) => ({ p, d: [inv[p.ip] ? `${modelOf(inv[p.ip])} · build ${inv[p.ip].build || "—"}` : t("w_setup_s")], tab: "sys" }));
  } else if (kind === "printers") {
    title = t("ds_pr");
    rows = peers.filter((p) => arr(((inv[p.ip] || {}).dev || {}).printers).some((x) => !isVirtualPr(x))).map((p) => ({ p, d: arr(inv[p.ip].dev.printers).filter((x) => !isVirtualPr(x)).map((x) => `${x.name}: ${prState(x)[1]}${x.jobs > 0 ? ` · ${t("dv_jobs", x.jobs)}` : ""}`), tab: "dev" }));
  }
  $("#drillTitle").textContent = `${title} · ${t("n_pc", rows.length)}`;
  $("#drillList").innerHTML = rows.length ? rows.map((r) => `<div class="drow" data-dopen="${esc(r.p.ip)}" data-dtab="${r.tab}"><span class="sdot ${r.p.online ? "on" : ""}"></span><div class="dmain"><b>${esc(disp(r.p))}</b><small>${esc([pathOf(grpOf(r.p)).map((g) => g.name).join(" / ") || t("ungrouped"), r.p.ip].join(" · "))}</small>${r.d.map((x) => `<span class="dd">${esc(x)}</span>`).join("")}</div>${goSplit(r.p, r.p.online ? "primary" : "ghost")}</div>`).join("") : `<div class="dempty">${ic("check")}<span>${t("drill_none")}</span></div>`;
  $("#drillDlg").showModal();
}
$("#drillList").addEventListener("click", (e) => {
  const g = e.target.closest("[data-go]"); if (g) { $("#drillDlg").close(); return connect(g.dataset.go, g.dataset.name); }
  const r = e.target.closest("[data-dopen]"); if (r) { $("#drillDlg").close(); openInfo(r.dataset.dopen); infoTab = r.dataset.dtab || "ov"; renderInfo(); }
});
$("#vToday").addEventListener("click", async (e) => {
  const el = (s) => e.target.closest(s);
  const cf = el("[data-cf]"); if (cf) { ovCf = cf.dataset.cf; return renderTodo(); }
  if (el("[data-gonet]")) return setView("net");
  if (el("[data-rmall]")) return $("#histBtn").click();
  const fl = el("[data-fl]"); if (fl) { sel = ""; lsSet("rd.sel", sel); stF = fl.dataset.fl; return setView("fleet"); }
  const site = el("[data-site]"); if (site) { stF = ""; return selectGroup(site.dataset.site); }
  const go = el("[data-go]"); if (go) return connect(go.dataset.go, go.dataset.name);
  const wl = el("[data-wl]"); if (wl) return openWorkLog(+wl.dataset.wl, wl.dataset.wln, "");
  if (el("#recentAll")) return $("#histBtn").click();
  const rg = el("[data-rq-go]"); if (rg) { const k = tks.find((x) => x.id === rg.dataset.rqGo), p = k && peerBy(k.ip); if (!p) return; try { const r = await api("/api/connect", { target: p.ip }); toast(t("opening") + disp(p)); await tkPost({ id: k.id, link: r.hid }); openWorkLog(r.hid, disp(p), k.id); } catch (err) { toast(err.message, true); } return; }
  const rc = el("[data-rq-cc]"); if (rc) { const k = tks.find((x) => x.id === rc.dataset.rqCc); if (k) openClaude(k); return; }
  const rd = el("[data-rq-done]"); if (rd) { await tkPost({ id: rd.dataset.rqDone, status: "done" }); renderNav(); return renderToday(); }
  const rq = el("[data-req]"); if (rq) { tkSel = rq.dataset.req; renderTicket(); return $("#reqDlg").showModal(); }
  const inf = el("tr[data-info]"); if (inf) return openInfo(inf.dataset.info);
  const oi = el("[data-oi]"); if (oi) return openInfo(oi.dataset.oi);
  const dr = el("[data-drill]"); if (dr) return openDrill(dr.dataset.drill);
  const tr = el("[data-tr]"); if (tr && !el("button")) return openInfo(tr.dataset.tr);
});
$("#ovTodo").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("[data-tr]")) { e.preventDefault(); e.target.click(); } });

function similar(k) {
  const srcs = new Set(((k.diag && k.diag.errors) || []).map((e) => e.src)), words = (k.title || "").toLowerCase().split(/\s+/).filter((w) => w.length > 2);
  const past = tks.filter((x) => x.id !== k.id && x.status === "done" && x.log && x.log.length);
  let best = null, score = 0;
  for (const x of past) { let s = 0; ((x.diag && x.diag.errors) || []).forEach((e) => srcs.has(e.src) && s++); words.forEach((w) => (x.title || "").toLowerCase().includes(w) && (s += 0.5)); if (s > score) { score = s; best = x; } }
  return score >= 1 ? best : null;
}
function tkDevs(d) {
  const pr = arr(d.printers).filter((x) => !isVirtualPr(x)), bad = arr(d.badDevs);
  if (!pr.length && !bad.length && !d.ssid) return "";
  const row = (icn, name, sub, k, s, s2) => `<div class="dv-row"><span class="dic">${ic(icn)}</span><div><b>${esc(name)}</b><small>${esc(sub || "")}</small></div>${stPill(k, s, s2)}</div>`;
  return `<div class="dv-sec tkdv"><h3>${ic("printer")} ${t("tk_devs")}</h3>
    ${pr.map((x) => { const [k, s] = prState(x); return row("printer", x.name, x.def ? t("dv_default") : "", k, s, x.jobs > 0 ? t("dv_jobs", x.jobs) : ""); }).join("")}
    ${d.ssid ? row("wifi", `Wi-Fi “${d.ssid}”`, d.signal ? `${t("dv_sig")} ${d.signal}%` : "", d.signal && d.signal < 50 ? "warn" : "ok", d.signal && d.signal < 50 ? t("dv_weak") : t("dv_conn")) : ""}
    ${bad.map((x) => row("usb", x.name, t("cls_" + x.cls) === "cls_" + x.cls ? x.cls : t("cls_" + x.cls), "bad", t("dv_drvbad"), errTxt(x.err))).join("")}</div>`;
}
let aiPoll = 0;
function renderTicket() {
  const k = tks.find((x) => x.id === tkSel), box = $("#tkDetail");
  if (!k) { box.innerHTML = `<div class="empty-q">${ic("ticket")}<b>${t("tk_pick")}</b></div>`; return; }
  const p = peerBy(k.ip), g = p ? pathOf(grpOf(p)) : [], site = [...g].reverse().find((x) => x.contact || x.phone) || {};
  const d = k.diag || {};
  const tile = (v, lab, bad) => `<div class="dg ${bad ? "bad" : ""}"><b>${esc(v)}</b>${esc(lab)}</div>`;
  const diag = k.diag ? `<div><h4>${t("tk_diag")}</h4><div class="diag">
      ${tile(d.diskGB ? t("free_pct", Math.round((d.diskFreeGB / d.diskGB) * 100)) : "—", t("s_disk"), d.diskGB && d.diskFreeGB / d.diskGB < 0.1)}
      ${tile(d.ramGB ? `${d.ramUsedGB}/${d.ramGB} GB` : "—", t("ram_used"), d.ramGB && d.ramUsedGB / d.ramGB > 0.9)}
      ${tile(d.net === false ? t("net_down") : d.dns === false ? t("dns_down") : t("net_ok"), t("net_t"), d.net === false || d.dns === false)}
      ${tile(t("n_times", d.crashes1h || 0), t("crash_1h"), d.crashes1h > 0)}</div>
      ${(d.errors || []).length ? `<div class="err">${d.errors.slice(0, 6).map((e) => `<div><span class="e">${fmtWhen(e.at).slice(-5)} ${esc(e.src)}</span> · ${esc(e.msg)}</div>`).join("")}</div>` : ""}
      ${tkDevs(d)}</div>` : "";
  const sim = similar(k);
  box.innerHTML = `<div><div class="fine">${esc(k.id)} · ${t("src_" + k.source)} · ${fmtWhen(k.created)}</div><h2>${esc(k.title)}</h2>
      <div class="fine">${esc([tkDev(k), g.map((x) => x.name).join(" / "), d.user || "", k.contact || [site.contact, site.phone].filter(Boolean).join(" ")].filter(Boolean).join(" · "))}</div></div>
    <div class="line">${p ? `<button class="primary" type="button" data-tk-go ${p.online ? "" : "disabled"}>${ic("monitor")}${t("tk_remote")}</button>${k.status !== "done" ? `<button class="claude" type="button" data-tk-cc><span class="spark">✦</span>${t("cc_btn")}</button>` : ""}<button class="ghost" type="button" data-info="${esc(p.ip)}">${t("tk_dev")}</button>` : ""}<span class="fine">${tkMin(k) >= 1 ? t("tk_time", Math.round(tkMin(k))) : ""}</span><span class="sp"></span>${k.status !== "done" ? `<button class="ghost" type="button" data-tk-st="done">${ic("check")}${t("req_done")}</button>` : `<span class="wchip ok">${t("req_closed")}</span>`}</div>
    ${aiCard(k)}
    ${k.text ? `<div><h4>${t(k.source === "help" ? "tk_cust" : "tk_detail")}</h4><div class="note full">${esc(k.text)}</div></div>` : ""}
    ${diag}
    ${sim ? `<div class="hint">${t("tk_sim", fmtWhen(sim.created).slice(0, 10), tkDev(sim))} <b>${esc(sim.log[sim.log.length - 1].text)}</b></div>` : ""}
    ${k.shot ? `<div><h4>${t("tk_shot")}</h4><img class="shotimg" id="tkShot" alt=""></div>` : ""}
    <div><h4>${t("tk_log")}</h4>${(k.log || []).map((l) => `<div class="tl-i"><time class="mono">${fmtWhen(l.at).slice(-5)}</time><div class="log">${l.by === "claude" ? `<span class="who w-c">${t("by_claude")}</span>` : ""}${esc(l.text)}</div></div>`).join("")}
      <div class="line" style="margin-top:8px"><input id="tkNote" data-tp="tk_note_ph" placeholder="${esc(t("tk_note_ph"))}"><button class="ghost" type="button" id="tkNoteSave">${t("save")}</button></div></div>`;
  clearTimeout(aiPoll); if (aiBusy(k.ai)) aiPoll = setTimeout(loadTickets, 3000);
  if (k.shot) fetch(`/api/ticketshot?id=${encodeURIComponent(k.id)}`, { headers: { "X-Token": TOKEN, "X-Session": SESS } }).then((r) => r.blob()).then((b) => { const im = $("#tkShot"); if (im) im.src = URL.createObjectURL(b); });
}
async function tkPost(body) { try { const r = await api("/api/tickets", body); const i = tks.findIndex((x) => x.id === r.id); if (i >= 0) tks[i] = r; else tks.unshift(r); renderNav(); return r; } catch (e) { toast(e.message, true); } }
$("#tkDetail").addEventListener("click", async (e) => {
  const k = tks.find((x) => x.id === tkSel); if (!k) return;
  const st = e.target.closest("[data-tk-st]");
  if (st) { await tkPost({ id: k.id, status: st.dataset.tkSt }); $("#reqDlg").close(); return renderToday(); }
  if (e.target.closest("[data-tk-go]")) {
    const p = peerBy(k.ip); if (!p) return;
    try { const r = await api("/api/connect", { target: p.ip }); toast(t("opening") + disp(p)); await tkPost({ id: k.id, link: r.hid }); $("#reqDlg").close(); openWorkLog(r.hid, disp(p), k.id); } catch (err) { toast(err.message, true); }
    return;
  }
  if (e.target.closest("[data-tk-cc]")) return openClaude(k);
  if (e.target.closest("[data-ai-setup]")) { openSettings(); setTimeout(() => $("#aiSect").scrollIntoView({ block: "start" }), 50); return; }
  if (e.target.closest("[data-ai-run]")) { try { await api("/api/ai", { analyze: k.id }); k.ai = { busy: true, at: new Date().toISOString() }; renderTicket(); } catch (err) { toast(err.message, true); } return; }
  if (e.target.closest("#tkNoteSave")) { const v = $("#tkNote").value.trim(); if (!v) return $("#tkNote").focus(); await tkPost({ id: k.id, note: v }); renderTicket(); }
});
// ---------- เมนูเครื่องมือ ----------
const menu = $("#toolMenu"), menuBtn = $("#toolBtn");
function setMenu(open) { menu.hidden = !open; menuBtn.setAttribute("aria-expanded", open); if (!open) quitArm = false, $("#mQuit span").textContent = t("quit"); }
let quitArm = false;
menuBtn.addEventListener("click", (e) => { e.stopPropagation(); setMenu(menu.hidden); });
document.addEventListener("click", (e) => { if (!menu.hidden && !e.target.closest(".menu-wrap")) setMenu(false); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });
menu.addEventListener("click", (e) => { const b = e.target.closest("button[role=menuitem]"); if (b && b.id !== "mQuit" && b.id !== "themeBtn") setMenu(false); });
$("#mManual").addEventListener("click", () => { $("#manualDlg").showModal(); $("#manualTarget").focus(); });
$("#mInbox").addEventListener("click", () => $("#inboxDlg").showModal());
$("#mQuit").addEventListener("click", async () => {
  if (!quitArm) { quitArm = true; $("#mQuit span").textContent = t("quit2"); return; }
  try { await api("/api/quit", {}); } catch {}
  document.body.innerHTML = `<div class="bye"><b>RemoteDesk</b><p>${t("bye")}</p></div>`;
});

// ส่งออกรายการเครื่อง (เปิดใน Excel ได้)
$("#mExport").addEventListener("click", async () => {
  await loadInv();
  const cell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const head = [t("h_group"), t("h_device"), t("orig_name"), "IP VPN", "LAN", t("i_status"), t("s_user"), t("s_model"), "SN", "Windows", t("s_ver"), "Build", "CPU", "RAM (GB)", t("s_disk") + " (GB)", t("s_disk") + " free (GB)", "MAC", t("s_boot"), t("i_warn"), t("note_t"), t("e_upd")];
  const rows = [...peers].sort((a, b) => pathOf(grpOf(a)).map((g) => g.name).join("/").localeCompare(pathOf(grpOf(b)).map((g) => g.name).join("/")) || disp(a).localeCompare(disp(b))).map((p) => {
    const d = inv[p.ip] || {}, l = labels[p.ip] || {};
    return [pathOf(grpOf(p)).map((g) => g.name).join(" / "), disp(p), p.name, p.ip, (d.lan || []).join(", "), t(p.online ? "online" : "offline"), d.user, d.manufacturer || d.model ? modelOf(d) : "", d.serial,
      String(d.os || "").replace(/^Microsoft\s+/, ""), d.displayVersion, d.build, d.cpu, d.ramGB, d.diskGB, d.diskFreeGB, (d.mac || []).join(", "), d.lastBoot ? fmtWhen(d.lastBoot) : "",
      warnsOf(p).map((x) => x.k).join(" · "), l.note, d.collected ? fmtWhen(d.collected) : ""];
  });
  saveFile(`RemoteDesk-devices-${stamp()}.csv`, "\ufeff" + [head, ...rows].map((r) => r.map(cell).join(",")).join("\r\n"), "text/csv;charset=utf-8");
  toast(t("exp_done", rows.length));
});

// ---------- บันทึกงานซ่อม ----------
let wlId = 0, wlTk = "";
function openWorkLog(id, name, tk) {
  if (!id) return;
  wlId = id; wlTk = tk || ""; $("#wlTitle").textContent = t("wl_title", name); $("#wlText").value = ""; $("#workBar").hidden = false;
}
$("#wlClose").addEventListener("click", () => { $("#workBar").hidden = true; });
$("#wlSave").addEventListener("click", async () => {
  const note = $("#wlText").value.trim(); if (!note) return $("#wlText").focus();
  try {
    await api("/api/history", { id: wlId, note });
    if (wlTk) { await api("/api/tickets", { id: wlTk, note }); loadTickets(); }
    $("#workBar").hidden = true; toast(t("wl_saved")); if ($("#infoDlg").open) openInfo(infoIp);
  }
  catch (e) { toast(e.message, true); }
});
$("#wlText").addEventListener("keydown", (e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) $("#wlSave").click(); });

$("#manualGo").addEventListener("click", () => { const v = $("#manualTarget").value.trim(); if (v) { $("#manualDlg").close(); connect(v); } });
$("#manualTarget").addEventListener("keydown", (e) => { if (e.key === "Enter") $("#manualGo").click(); });

const fi = $("#fileInput"), drop = $("#drop");
fi.addEventListener("change", () => ($("#fileNames").textContent = [...fi.files].map((f) => f.name).join(", ")));
["dragover", "dragenter"].forEach((ev) => drop.addEventListener(ev, (e) => { e.preventDefault(); drop.classList.add("hover"); }));
["dragleave", "drop"].forEach((ev) => drop.addEventListener(ev, () => drop.classList.remove("hover")));
drop.addEventListener("drop", (e) => { e.preventDefault(); fi.files = e.dataTransfer.files; fi.dispatchEvent(new Event("change")); });
$("#sendBtn").addEventListener("click", async () => {
  if (!sendPeer || !fi.files.length) return toast(t("pick"), true);
  const fd = new FormData(); fd.append("peer", sendPeer); [...fi.files].forEach((f) => fd.append("file", f));
  const b = $("#sendBtn"); b.disabled = true; b.textContent = t("sending");
  try { const r = await api("/api/sendfile", fd); toast(`${t("sent_ok")} ${r.count}`); $("#sendDlg").close(); }
  catch (e) { toast(e.message, true); }
  b.disabled = false; b.textContent = t("send_btn");
});
$("#recvBtn").addEventListener("click", async () => {
  try { const r = await api("/api/receive", {}); $("#recvList").innerHTML = r.files.length ? r.files.map((f) => `<li>${esc(f)}</li>`).join("") : `<li>${t("no_files")}</li>`; }
  catch (e) { toast(e.message, true); }
});
$("#openDl").addEventListener("click", () => api("/api/open", { what: "downloads" }).catch((e) => toast(e.message, true)));
$("#secBtn").addEventListener("click", () => $("#secDlg").showModal());
$("#openRd").addEventListener("click", () => api("/api/open", { what: "rustdesk" }).catch((e) => toast(e.message, true)));
$$("[data-open]").forEach((a) => a.addEventListener("click", (e) => { e.preventDefault(); api("/api/open", { what: a.dataset.open }); }));
$("#shieldSw").addEventListener("change", async (e) => {
  try { await api("/api/shields", { on: e.target.checked }); } catch (err) { toast(err.message, true); }
  refresh();
});

// ---------- Login (root) ----------
let gateP = null;
function authGate() {
  if (gateP) return gateP;
  gateP = new Promise(async (done) => {
    const g = $("#authGate"), err = $("#aErr");
    let st = {}, mode = "login", pick = "";
    const load = async (rescan) => { try { st = await api("/api/auth" + (rescan ? "?rescan=1" : "")); } catch (e) { st = {}; } };
    await load();
    if (st.loggedIn) { gateP = null; return done(); }
    const draw = () => {
      const found = st.found || [];
      $("#aSeg").hidden = st.joined;
      $$("#aSeg button").forEach((b) => b.classList.toggle("on", b.dataset.m === mode));
      $("#aPeers").hidden = mode !== "join";
      $("#aPeers").innerHTML = found.length ? found.map((f) => `<button type="button" class="apeer${f.ip === pick ? " on" : ""}" data-ip="${esc(f.ip)}"><i class="d"></i><b>${esc(f.name)}</b><small>${esc(f.ip)}</small><span class="sp"></span></button>`).join("")
        : `<div class="anote">ยังไม่เจอเครื่องของคุณที่เปิด RemoteDesk อยู่ในวง VPN<br><a href="#" id="aRescan">ค้นหาอีกครั้ง</a></div>`;
      $("#aPw2F").hidden = mode !== "setup";
      $("#aTitle").textContent = mode === "setup" ? "ตั้งรหัสผ่าน" : mode === "join" ? "เข้าร่วมกับเครื่องของคุณ" : "RemoteDesk";
      $("#aSub").innerHTML = mode === "setup" ? "ผู้ใช้ของโปรแกรมนี้คือ <b>root</b>" : mode === "join" ? "ดึงข้อมูลทั้งหมดมาเก็บไว้ในเครื่องนี้" : "เข้าสู่ระบบ · " + esc(st.me || "");
      $("#aPwLbl").textContent = mode === "setup" ? "รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)" : mode === "join" ? "รหัสผ่าน root" : "รหัสผ่าน";
      $("#aGo").textContent = mode === "setup" ? "ตั้งรหัสและเข้าใช้งาน" : mode === "join" ? "เข้าร่วมและดึงข้อมูล" : "เข้าสู่ระบบ";
      $("#aGo").disabled = mode === "join" && !pick;
      $("#aNote").textContent = mode === "setup" ? "ใช้รหัสนี้กับทุกเครื่องของคุณ · ทำบนเครื่องแรกเท่านั้น" : mode === "join" ? "ทำครั้งเดียวตอนลงเครื่องใหม่ · ครั้งต่อไป Login ได้เลย ไม่ต้องรอเครื่องไหน" : "";
    };
    if (!st.joined) { mode = (st.found || []).length ? "join" : "setup"; pick = (st.found || [])[0]?.ip || ""; }
    draw(); err.hidden = true; g.hidden = false; setTimeout(() => $("#aPw").focus(), 50);
    $("#aSeg").onclick = (e) => { const b = e.target.closest("button"); if (!b) return; mode = b.dataset.m; err.hidden = true; draw(); };
    $("#aPeers").onclick = async (e) => {
      const b = e.target.closest(".apeer"); if (b) { pick = b.dataset.ip; draw(); return; }
      if (e.target.id === "aRescan") { e.preventDefault(); $("#aPeers").innerHTML = `<div class="anote">กำลังค้นหา…</div>`; await load(true); pick = (st.found || [])[0]?.ip || ""; draw(); }
    };
    $("#authForm").onsubmit = async (e) => {
      e.preventDefault(); err.hidden = true;
      const pw = $("#aPw").value, rem = $("#aRem").checked;
      if (mode === "setup" && pw !== $("#aPw2").value) { err.textContent = "รหัสผ่านสองช่องไม่ตรงกัน"; err.hidden = false; return; }
      const b = $("#aGo"), txt = b.textContent; b.disabled = true; b.textContent = mode === "join" ? "กำลังดึงข้อมูล…" : "กำลังตรวจ…";
      try {
        const r = await api("/api/auth", { action: mode, pw, ip: pick, remember: rem });
        setSess(r.session, rem); $("#aPw").value = $("#aPw2").value = ""; g.hidden = true; gateP = null; done();
      } catch (x) { err.textContent = x.message; err.hidden = false; b.textContent = txt; b.disabled = false; }
    };
  });
  return gateP;
}
async function loadSync() {
  try {
    const r = await api("/api/syncstat"); const c = $("#syncChip"); c.hidden = false;
    c.classList.toggle("solo", !r.online);
    $("#syncTxt").textContent = r.online ? `ซิงก์แล้ว · ${r.online + 1} เครื่อง` : (r.peers || []).length ? `ทำงานเครื่องเดียว${r.pending ? ` · รอซิงก์ ${r.pending} รายการ` : ""}` : "เครื่องเดียว";
    c.title = (r.peers || []).map((p) => `${p.name || p.ip} · ซิงก์ล่าสุด ${p.lastOK ? new Date(p.lastOK).toLocaleString("th-TH") : "-"}`).join("\n");
  } catch {}
}
$("#mLogout").addEventListener("click", async () => { try { await api("/api/auth", { action: "logout" }); } catch {} setSess(""); location.reload(); });

authGate().then(() => {
  setInterval(() => api("/api/ping", {}).catch(() => {}), 10000);
  api("/api/ping", {}).catch(() => {});
  applyLang(); refresh(); loadPeers().then(() => loadInv()).then(loadTickets).then(loadLast); checkUpdate(); loadAI(); setView(curView); loadSync();
  setInterval(loadTickets, 30000);
  setInterval(refresh, 15000); setInterval(loadPeers, 30000); setInterval(loadSync, 15000); setInterval(loadLast, 30000); loadOmada(); setInterval(loadOmada, 30000); loadRuijie(); setInterval(loadRuijie, 60000);
});

// ↑ ↓ เลือกรายการ · ← → ย่อ/ขยาย (หน้าเครือข่าย)
addEventListener("keydown", (e) => {
  if (curView !== "net" || document.querySelector("dialog[open]") || /INPUT|TEXTAREA|SELECT/.test((e.target.tagName || ""))) return;
  const rows = [...$$("#nlb .nrow")].filter((r) => !r.closest(".nkids:not(.open)")); if (!rows.length) return; const i = rows.findIndex((r) => r.classList.contains("sel"));
  if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); const n = rows[Math.max(0, Math.min(rows.length - 1, i < 0 ? 0 : i + (e.key === "ArrowDown" ? 1 : -1)))]; if (n) netSelect(n.dataset.nsel); }
  if ((e.key === "ArrowLeft" || e.key === "ArrowRight") && netCur.key.startsWith("dev:")) { e.preventDefault(); const m = netCur.key.slice(4); netOpen[m] = e.key === "ArrowRight"; lsSet("rd.netopen", JSON.stringify(netOpen)); netDrawList(); }
});

$("#omSect") && $("#omSect").addEventListener("change", async (e) => { if (!e.target.closest("[data-nns]")) return; const v = Object.fromEntries($$("#omSect [data-nns]").map((x) => [x.dataset.nns, x.checked])); try { om = await api("/api/omada", { notify: v }); toast("บันทึกการแจ้งเตือนแล้ว"); } catch (x) { toast(x.message, true); } });

// เข้าถึงด้วยคีย์บอร์ด: ทุกอย่างที่คลิกได้ในหน้าเครือข่าย กด Tab ไปถึง และกด Enter/Space ได้
function netA11y() {
  $$("#vNet .clk:not(button):not(a), #vNet [data-netdev]:not(button), #vNet [data-ndev]:not(button):not(a), #vNet [data-ncl]:not(button):not(a), #vNet [data-nport]:not(button)").forEach((el) => {
    if (el.querySelector("button,a,input")) { el.removeAttribute("role"); return; }
    if (el.tabIndex < 0 || !el.hasAttribute("tabindex")) { el.setAttribute("tabindex", "0"); el.setAttribute("role", "button"); }
    if (!el.getAttribute("aria-label")) { const t = (el.querySelector("b") || el).textContent.trim().slice(0, 80); if (t) el.setAttribute("aria-label", t); }
  });
  $$("#vNet .npb").forEach((el) => el.setAttribute("tabindex", "0"));
}
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.closest && e.target.matches("#vNet [role=button][tabindex]")) { e.preventDefault(); e.target.dispatchEvent(new MouseEvent("click", { bubbles: true })); } });
new MutationObserver(() => { if (curView === "net") netA11y(); }).observe(document.body, { childList: true, subtree: true });

// ตั้งค่า: แบ่งเป็นแท็บ ไม่ต้องเลื่อนยาว
let setTabI = 0;
function paintSetTabs() {
  const form = $("#setForm"); if (!form) return;
  const secs = [...form.querySelectorAll(".setbody > section.sect")].filter((s) => !s.hidden);
  if (!secs.length) return;
  if (setTabI >= secs.length) setTabI = 0;
  const nav = $("#setTabs");
  if (!nav) return;
  const short = (s) => { const k = ((s.querySelector("h3 [data-t], h3[data-t]") || {}).dataset || {}).t; const m = t("set_tabs"); return (m && m[k]) || (s.querySelector("h3") || {}).textContent || ""; };
  nav.innerHTML = secs.map((s, i) => `<button type="button" role="tab" aria-selected="${i === setTabI}" class="setnav-i${i === setTabI ? " on" : ""}" data-settab="${i}">${esc(short(s))}</button>`).join("");
  [...form.querySelectorAll(".setbody > section.sect")].forEach((s) => s.classList.toggle("stoff", secs.indexOf(s) !== setTabI));
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-settab]"); if (b) { setTabI = +b.dataset.settab; paintSetTabs(); } });
$("#setForm").addEventListener("submit", (e) => e.preventDefault()); // เป็นหน้าแล้ว ไม่ใช่ dialog

// ---------- Ruijie Cloud ----------
async function loadRuijie() {
  try { rj = await api("/api/ruijie"); } catch { return; }
  netBadge(); paintRjSet();
  if (curView === "today") renderOvNet();
  if (curView === "net" && (netBrand === "rj" || !om.email)) renderNet();
}
function paintRjSet() {
  if (!$("#rjApp")) return;
  if (document.activeElement !== $("#rjUrl")) $("#rjUrl").value = rj.url || "";
  if (document.activeElement !== $("#rjApp")) $("#rjApp").value = rj.appid || "";
  $("#rjSec").placeholder = rj.hasSecret ? "เก็บไว้แล้ว · เว้นว่างถ้าไม่เปลี่ยน" : "";
  $("#rjClear").hidden = !rj.appid; $("#rjProbe").hidden = !rj.appid;
  const s = rj.snap || {}, st = $("#rjStat"), bad = s.err && (!s.at || s.errAt > s.at);
  st.className = "fine" + (bad ? " bad-t" : "");
  st.textContent = !rj.appid ? "ยังไม่ได้ตั้งค่า" : bad ? "ดึงข้อมูลไม่ได้: " + s.err : s.at ? `ใช้งานอยู่ · ${rjSites().length} โครงการ · อัปเดต ${ago(new Date(s.at).toISOString())}` : "กำลังดึงข้อมูล…";
}
$("#rjProbe").addEventListener("click", async () => {
  const b = $("#rjProbe"), o = $("#rjProbeOut"), tx = b.textContent; b.disabled = true; b.textContent = "กำลังทดสอบ…"; o.hidden = false; o.textContent = "";
  try { const r = await api("/api/ruijie", { probe: true }); o.textContent = r.probe; } catch (e) { o.textContent = e.message; }
  b.disabled = false; b.textContent = tx;
});
$("#rjSave").addEventListener("click", async () => {
  const b = $("#rjSave"), tx = b.textContent; b.disabled = true; b.textContent = "กำลังตรวจ…";
  try { rj = await api("/api/ruijie", { url: $("#rjUrl").value.trim(), appid: $("#rjApp").value.trim(), secret: $("#rjSec").value }); $("#rjSec").value = ""; toast("เชื่อม Ruijie Cloud แล้ว"); netBadge(); paintRjSet(); if (curView === "net") renderNet(); }
  catch (e) { toast(e.message, true); $("#rjStat").className = "fine bad-t"; $("#rjStat").textContent = e.message; }
  b.disabled = false; b.textContent = tx;
});
$("#rjClear").addEventListener("click", async () => { try { rj = await api("/api/ruijie", { clear: true }); toast("เลิกใช้ Ruijie แล้ว"); netBadge(); paintRjSet(); if (curView === "net") renderNet(); } catch (e) { toast(e.message, true); } });
const rjTypeL = { gateway: "เราเตอร์", switch: "Switch", ap: "AP" };
function rjIssues(s) {
  const out = [];
  s.devices.filter((d) => !d.online).forEach((d) => out.push({ lv: "bad", t: `${d.name} หลุด`, h: `${rjTypeL[d.type]} · ${d.model}${d.lastSeen ? " · เห็นล่าสุด " + ago(new Date(d.lastSeen).toISOString()) : ""}`, sn: d.sn }));
  const weak = s.clients.filter((c) => c.wifi && c.rssi && c.rssi < -75);
  if (weak.length) out.push({ lv: "info", t: `สัญญาณ Wi-Fi อ่อน ${weak.length} เครื่อง`, h: weak.slice(0, 3).map((c) => `${c.name} (${c.rssi} dBm)`).join(", ") });
  if (s.err) out.push({ lv: "warn", t: "ดึงข้อมูลบางส่วนไม่ได้", h: s.err });
  return out;
}
function renderRj() {
  const body = $("#netBody"), snap = rj.snap || {}, sites = rjSites();
  $("#netSub").innerHTML = `<span class="livedot"></span>Ruijie Cloud · ทุก 3 นาที · ${snap.at ? ago(new Date(snap.at).toISOString()) : "—"}`;
  if (!sites.length) { $("#netSites").innerHTML = ""; body.innerHTML = `<div class="empty-state" id="rjBody"><b>${snap.err ? esc("ดึงข้อมูล Ruijie ไม่ได้: " + snap.err) : "กำลังดึงข้อมูลจาก Ruijie Cloud…"}</b></div>`; return; }
  if (!sites.some((s) => String(s.id) === rjSite)) rjSite = String((sites.find((s) => s.devices.some((d) => !d.online)) || sites[0]).id);
  $("#netSites").innerHTML = sites.map((s) => { const dn = s.devices.filter((d) => !d.online).length; return `<button type="button" class="fchip ${String(s.id) === rjSite ? "sel" : ""} ${dn ? "bad" : ""}" data-rjsite="${s.id}"><i style="background:${dn ? "var(--bad)" : "#16a34a"}"></i>${esc(s.name.trim())}${dn ? ` <b>${dn}</b>` : ""}</button>`; }).join("");
  const s = sites.find((x) => String(x.id) === rjSite), ds = s.devices, on = ds.filter((d) => d.online).length, iss = rjIssues(s), cl = s.clients, wifi = cl.filter((c) => c.wifi).length;
  const bad = iss.filter((i) => i.lv === "bad").length, lv = bad ? "bad" : iss.some((i) => i.lv === "warn") ? "warn" : "ok";
  const by = (ty) => { const x = ds.filter((d) => d.type === ty); return x.length ? `${rjTypeL[ty]} ${x.filter((d) => d.online).length}/${x.length}` : ""; };
  const weak = cl.filter((c) => c.wifi && c.rssi && c.rssi < -75).length, rate = cl.reduce((a, c) => a + (c.downRate || 0) + (c.upRate || 0), 0);
  const k = (attr, hot, icn, icls, lab, num, desc) => `<button type="button" class="nk ${hot}" ${attr}><span class="top"><span class="nib ${icls}">${ic(icn)}</span>${lab}</span><b class="n">${num}</b><span class="d">${desc}</span></button>`;
  const hs = ((rj.snap || {}).hist || {})[String(s.id)] || [], score = Math.max(0, Math.min(100, 100 - bad * 18 - iss.filter((i) => i.lv === "warn").length * 7 - iss.filter((i) => i.lv === "info").length * 2));
  const rR = 27, cC = 2 * Math.PI * rR, col = lv === "bad" ? "var(--bad)" : lv === "warn" ? "var(--warn)" : "var(--ok)";
  const hsSpan = hs.length ? hs[hs.length - 1].at - hs[0].at : 0, allOn = hsSpan >= 3600000 ? (hs.filter((p) => p.on === p.all).length / hs.length) * 100 : null, sts = hs.map((p) => (p.on < p.all ? (p.on === 0 ? "down" : "slow") : "ok"));
  const kp = `<div class="nkpis">
    <button type="button" class="nk nkh" data-rjjump="iss"><span class="ring"><svg width="64" height="64" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="${rR}" fill="none" stroke="var(--s3)" stroke-width="7"/><circle cx="32" cy="32" r="${rR}" fill="none" stroke="${col}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(score / 100) * cC} ${cC}" transform="rotate(-90 32 32)"/></svg><b>${score}</b></span><span class="t"><span>คะแนนเครือข่าย</span><b class="${lv === "ok" ? "ok-t" : lv === "bad" ? "bad-t" : "warn-t"}">${lv === "ok" ? "ทุกอย่างปกติ" : `ต้องแก้ ${iss.filter((i) => i.lv !== "info").length} อย่าง`}</b><small>${esc(lv === "ok" ? `อุปกรณ์ออนไลน์ครบ ${on} ตัว` : iss[0].t)}</small></span></button>
    ${k('data-rjjump="dev"', on < ds.length ? "hot" : "", "lan", on < ds.length ? "bad" : "ok", "อุปกรณ์ออนไลน์", `<span class="${on < ds.length ? "bad-t" : ""}">${on}</span><small>/${ds.length}</small>`, [by("gateway"), by("switch"), by("ap")].filter(Boolean).join(" · ") || "—")}
    ${k('data-rjjump="cl"', "", "user", "acc", "เครื่องที่ต่อ", cl.length, `สาย ${cl.length - wifi} · Wi-Fi ${wifi}${sparkSvg(hs.map((p) => p.c))}`)}
    ${k('data-rjjump="cl"', "", "download", "acc", "ใช้เน็ตรวมตอนนี้", rate ? fmtRate(rate).replace(/ (\w+)$/, "<small>$1</small>") : "—", `รวมทุกเครื่องที่ต่อ${sparkSvg(hs.map((p) => p.rx + p.tx))}`)}
    ${k('data-rjjump="iss"', allOn != null && allOn < 99 ? "hotw" : weak ? "hotw" : "", "pulse", allOn != null && allOn < 99 ? "warn" : "ok", "อุปกรณ์ครบ 24 ชม.", allOn == null ? "—" : `<span class="${allOn < 99 ? "warn-t" : "ok-t"}">${allOn >= 99.95 ? "100" : allOn.toFixed(1)}</span><small>%</small>`, `${allOn != null ? `เก็บมา ${Math.round(hsSpan / 3600000)} ชม. · Wi-Fi อ่อน ${weak}` : "กำลังเก็บข้อมูล (ครบ 1 ชม. จะขึ้น)"}${allOn != null ? stripHtml(sts) : ""}`)}
  </div>`;
  const sev = { bad: ["bad", "alert"], warn: ["warn", "alert"], info: ["acc", "help"] };
  const rEvs = ((rj.snap || {}).events || []).filter((e) => e.site === s.id).sort((a, b) => b.at - a.at), lastEv = (sn) => rEvs.find((e) => e.sn === sn);
  const issH = iss.map((i) => { const le = i.sn && lastEv(i.sn); return `<div class="it7 ${i.sn ? "clk" : ""}" ${i.sn ? `data-rjdev="${esc(i.sn)}"` : ""}><span class="nib ${sev[i.lv][0]}">${ic(sev[i.lv][1])}</span><span><b>${esc(i.t)}</b><small>${esc(i.h)}</small>${i.sn ? `<span class="itc"><button type="button" data-mapgo="rt:${esc(i.sn)}">ดูในผัง ›</button></span>` : ""}</span><span class="tm">${le ? hhmm(le.at) + `<small>${esc(ago(new Date(le.at).toISOString()))}</small>` : ""}</span></div>`; }).join("") || `<div class="dempty">${ic("check")}<span>ไม่มีอะไรต้องแก้ตอนนี้</span></div>`;
  const devRows = ["gateway", "switch", "ap"].map((ty) => { const x = ds.filter((d) => d.type === ty); if (!x.length) return "";
    return `<tr class="rjgh"><td colspan="7">${rjTypeL[ty]} <span class="fine">${x.filter((d) => d.online).length}/${x.length} ออนไลน์</span></td></tr>` + x.map((d) => `<tr class="clk ${rjDet === d.sn ? "sel" : ""} ${d.online ? "" : "off"}" data-rjdev="${esc(d.sn)}" tabindex="0"><td><span class="sdot ${d.online ? "on" : ""}"></span><b>${esc(d.name)}</b><small class="fine mono">${esc(d.sn)}</small></td><td class="fine">${esc(d.model)}</td><td class="mono">${esc(d.ip || "—")}${d.wanIp ? `<small class="fine"> · WAN ${esc(d.wanIp)}</small>` : ""}</td><td class="r">${d.online ? d.clients : "—"}</td><td>${d.online ? `<span class="wchip ok">ออนไลน์</span>` : `<span class="wchip bad">หลุด${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""}</span>`}</td></tr>`).join(""); }).join("");
  if (rtDrag && rtDrag.moved) return;
  const devList = ["gateway", "switch", "ap"].map((ty) => { const x = ds.filter((d) => d.type === ty); if (!x.length) return ""; return `<div class="rjpg">${rjTypeL[ty]} <span class="fine">${x.filter((d) => d.online).length}/${x.length}</span></div>` + x.map((d) => `<div class="it7 clk ${rjDet === d.sn ? "sel" : ""}" data-rjdev="${esc(d.sn)}" tabindex="0"><span class="nib ${d.online ? "ok" : "bad"}">${ic(d.type === "ap" ? "wifi" : d.type === "gateway" ? "globe" : "lan")}</span><span><b>${esc(d.name)}</b><small>${esc(d.model)} · ${esc(d.ip || "—")} · ${d.online ? `${s.clients.filter((c) => c.devSn === d.sn).length} เครื่อง` : "หลุด"}</small></span><span></span></div>`).join(""); }).join("");
  const tree = s.devices.length ? rjTreeSec(s) : rjTopo(s), cut = tree.indexOf('<section class="pcard ndetail'), mapH = cut > 0 ? tree.slice(0, cut) : tree, detH = cut > 0 ? tree.slice(cut) : "";
  const npanH = `<section class="pcard" id="npan"><div class="nptabs" role="group" aria-label="มุมมองแผงขวา"><button type="button" data-rjptab="iss" class="${rjPTab === "iss" ? "on" : ""}">ต้องดูแล <b class="${iss.length ? "bad" : ""}">${iss.length}</b></button><button type="button" data-rjptab="top" class="${rjPTab === "top" ? "on" : ""}">ใช้เน็ตมากสุด</button><button type="button" data-rjptab="ev" class="${rjPTab === "ev" ? "on" : ""}">เหตุการณ์ <b>${rEvs.length}</b></button><span class="sp"></span></div><div class="npb">${rjPTab === "top" ? topUseHtml(cl.map((c) => ({ name: c.name || c.mac, ip: c.ip, via: c.devName, rate: (c.downRate || 0) + (c.upRate || 0), d: c.downRate || 0, u: c.upRate || 0, tot: (c.down || 0) + (c.up || 0), attr: c.devSn ? `data-rjdev="${esc(c.devSn)}"` : "" })), (n) => { const d = ds.find((x) => x.name === n); return d ? `data-rjdev="${esc(d.sn)}"` : ""; }) : rjPTab === "ev" ? (rEvs.slice(0, 80).map((e) => evRow(e.at, e.kind, e.dev, e.kind === "up" && e.note ? `หลุดไป ${Math.max(1, Math.round(+e.note / 60))} นาที` : "", `data-rjdev="${esc(e.sn)}"`)).join("") || `<div class="dempty">${ic("check")}<span>ยังไม่มีเหตุการณ์ (เริ่มเก็บตั้งแต่อัปเวอร์ชันนี้)</span></div>`) : issH}</div></section>`;
  body.innerHTML = `<div id="rjBody">${kp}
    <div class="nrow2 rjmaprow">${mapH}${npanH}</div>${detH}<section class="pcard dvt" id="rjDvt"></section>
    <section class="pcard nuse" id="rjCl"><div class="nuseth"><h3>${ic("pin")} เครื่องที่ต่ออยู่ <span class="cnt">${cl.length} เครื่อง</span></h3>${rjDevF ? `<button type="button" class="fchip sel" data-rjclr>เฉพาะ ${esc((ds.find((d) => d.sn === rjDevF) || {}).name || rjDevF)} ✕</button>` : ""}<span class="sp" style="flex:1"></span><span class="cltools" id="rjClT">${clTools("Ruijie", s.clients)}</span><input id="rjq" class="ntq" type="search" placeholder="ค้นหา ชื่อ / IP / MAC / ต่อกับ" autocomplete="off" aria-label="ค้นหาเครื่องที่ต่อ" value="${esc(rjQ)}"></div>
      <div class="ntbw"><table class="ntbl"><thead><tr><th class="rk">#</th><th class=""><button type="button" data-rjsort="name">เครื่อง</button></th><th class=""><button type="button" data-rjsort="ip">IP</button></th><th class=""><button type="button" data-rjsort="loc">ต่อกับ</button></th><th class=""><button type="button" data-rjsort="sig">สัญญาณ</button></th><th class="r"><button type="button" data-rjsort="use">ใช้เน็ตตอนนี้</button></th><th class="r"><button type="button" data-rjsort="tot">ใช้ไปแล้ว</button></th><th class="r"><button type="button" data-rjsort="on">ออนไลน์มา</button></th></tr></thead><tbody id="rjtb">${rjRows(s)}</tbody></table></div><div class="clpg" id="rjPg"></div>
      <div class="nusef fine">กดหัวคอลัมน์เพื่อเปลี่ยนการเรียง · ข้อมูลจาก Ruijie Cloud อัปเดตทุก 3 นาที</div></section></div>`;
  dvPaint("rj", s);
  $$("#rjCl [data-rjsort]").forEach((b) => b.addEventListener("click", () => { rjSort = b.dataset.rjsort; lsSet("rd.rjsort", rjSort); clPage = 0; $("#rjtb").innerHTML = rjRows(rjSites().find((x) => String(x.id) === rjSite)); }));
  { const sc0 = rjSites().find((x) => String(x.id) === rjSite); if (sc0) $("#rjtb").innerHTML = rjRows(sc0); }
  $("#rjq").addEventListener("input", (e) => { rjQ = e.target.value.trim(); clPage = 0; const sc = rjSites().find((x) => String(x.id) === rjSite); if (sc) $("#rjtb").innerHTML = rjRows(sc); });
  if (s.devices.length) { rtWire(s); mapClasses("rt"); requestAnimationFrame(() => mmUpdate("rt")); }
}
let rjPortSel = "", rjPTab = "iss", rjTF = "all", rjDet = "", rjDetC = {}, rjZ = Math.min(1.5, Math.max(0.4, +ls("rd.rjzoom", "1") || 1));
const rjZSet = (z) => { rjZ = Math.round(Math.min(1.5, Math.max(0.4, z)) * 20) / 20; lsSet("rd.rjzoom", String(rjZ)); const tp = $("#rjTopo .rqtp"), l = $("#rjZl"); if (tp) tp.style.zoom = rjZ; if (l) l.textContent = Math.round(rjZ * 100) + "%"; };
function rjZFit() { const tp = $("#rjTopo .rqtp"); if (!tp) return; const room = Math.max(320, innerHeight - 230); let z = 1; for (; z > 0.4; z -= 0.05) { tp.style.zoom = z; if (tp.getBoundingClientRect().height <= room) break; } rjZSet(z); }
const rjQual = (r) => (!r ? "" : r >= -65 ? "g" : r >= -75 ? "m" : "w");
const rjQb = (cl) => { const q = cl.filter((c) => c.wifi && c.rssi).map((c) => rjQual(c.rssi)); if (!q.length) return `<div class="rqb"></div>`; const n = q.length, k = (x) => (q.filter((v) => v === x).length / n) * 100; return `<div class="rqb" aria-hidden="true"><i class="g" style="width:${k("g")}%"></i><i class="m" style="width:${k("m")}%"></i><i class="w" style="width:${k("w")}%"></i></div>`; };
const rjUse = (c) => (c.downRate || 0) + (c.upRate || 0);
function rjTopo(s) {
  const ds = s.devices; if (!ds.length) return "";
  const wan = (ds.find((d) => d.wanIp) || {}).wanIp || "", cl = s.clients;
  const cOf = (sn) => cl.filter((c) => c.devSn === sn), weak = (sn) => cOf(sn).filter((c) => c.wifi && c.rssi && c.rssi < -75).length;
  const prob = (d) => !d.online || weak(d.sn) > 0;
  const aps = ds.filter((d) => d.type === "ap"), core = ds.filter((d) => d.type !== "ap").sort((a, b) => (a.type === "gateway" ? 0 : 1) - (b.type === "gateway" ? 0 : 1));
  const fl = (d) => ((d.name || "").match(/FL[-_ ]?(\d+)/i) || [])[1], hasFl = aps.some(fl);
  const lanes = []; aps.slice().sort((a, b) => (a.name || "").localeCompare(b.name || "", "th", { numeric: true })).forEach((d) => { const f = hasFl ? fl(d) : ""; const k = f ? String(+f).padStart(3, "0") : "zz"; let l = lanes.find((x) => x.k === k); if (!l) lanes.push((l = { k, lab: f ? `ชั้น ${+f}` : hasFl ? "อื่นๆ" : "AP", d: [] })); l.d.push(d); });
  lanes.sort((a, b) => a.k.localeCompare(b.k));
  const short = (n) => (n || "").replace(/^AP\d*[-_ ]/i, "");
  const nBad = ds.filter(prob).length, rx = cl.reduce((a, c) => a + (c.downRate || 0), 0), tx = cl.reduce((a, c) => a + (c.upRate || 0), 0), wk = cl.filter((c) => c.wifi && c.rssi && c.rssi < -75).length;
  const tile = (d) => { const cs = cOf(d.sn), w = weak(d.sn), u = cs.reduce((a, c) => a + rjUse(c), 0), st = !d.online ? "off" : w ? "warn" : "";
    return `<button type="button" class="rqap ${st} ${rjDet === d.sn ? "sel" : ""}" data-rjdev="${esc(d.sn)}" aria-label="${esc(d.name)}"><span class="rqtip">${esc(d.model)} · ${esc(d.ip || "—")}<br>SN ${esc(d.sn)}</span><span class="rqr1"><span class="rqst"></span><b>${esc(short(d.name))}</b><span class="rqcn">${ic("user")}${d.online ? cs.length : "—"}</span></span>${rjQb(cs)}<span class="rqr2"><span>${!d.online ? `หลุด${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""}` : w ? `อ่อน ${w} เครื่อง` : "ออนไลน์"}</span><span class="mono">${d.online && u ? fmtRate(u) : d.online ? "0" : "—"}</span></span></button>`; };
  const lane = (l) => { const x = rjTF === "bad" ? l.d.filter(prob) : l.d; if (!x.length) return ""; const on = l.d.filter((d) => d.online).length, off = on < l.d.length, lc = l.d.flatMap((d) => cOf(d.sn));
    return `<div class="rqln ${off ? "off" : ""}"><div class="rqfh ${off ? "off" : ""}"><b>${esc(l.lab)}<em>${on}/${l.d.length}</em></b>${rjQb(lc)}<span>${off ? `หลุด ${l.d.length - on} ตัว · ` : ""}${lc.length} เครื่อง</span></div><div class="rqaps">${x.map(tile).join("")}</div></div>`; };
  const coreH = core.length ? core.map((d) => `<button type="button" class="rqnd rqcore ${d.online ? "" : "off"} ${rjDet === d.sn ? "sel" : ""}" data-rjdev="${esc(d.sn)}"><span class="rqhd"><span class="rqic">${ic("lan")}</span><span><b>${esc(d.name)}</b><small>${esc(rjTypeL[d.type] || d.type)} · ${esc(d.model)}</small></span></span><span class="rqkv"><span>สถานะ</span><span class="${d.online ? "" : "bad-t"}">${d.online ? "ออนไลน์" : "หลุด"}</span><span>IP</span><span>${esc(d.ip || "—")}</span><span>เครื่องที่ต่อ</span><span>${d.online ? cOf(d.sn).length : "—"}</span></span></button>`).join("")
    : `<div class="rqnd ghost"><span class="rqhd"><span class="rqic">${ic("lan")}</span><span><b>เราเตอร์ / Switch</b><small>ไม่มีข้อมูล</small></span></span><p>Ruijie ไม่ส่งรายชื่อให้บัญชีนี้</p></div>`;
  const lanesH = lanes.map(lane).join("") || `<div class="fine" style="padding:8px 0">ไม่มี AP ที่มีปัญหา</div>`;
  return `<section class="pcard" id="rjTopo"><div class="rqth"><h3>${ic("globe")} แผนผัง</h3><div class="rqsum"><span>AP <b>${aps.filter((d) => d.online).length}/${aps.length}</b></span>${core.length ? `<span>เราเตอร์/Switch <b>${core.filter((d) => d.online).length}/${core.length}</b></span>` : ""}<span>เครื่องที่ต่อ <b>${cl.length}</b></span><span>ใช้เน็ตตอนนี้ <b>${rx + tx ? fmtRate(rx + tx) : "0"}</b></span><span>สัญญาณอ่อน <b class="${wk ? "warn-t" : ""}">${wk}</b></span></div><span class="sp"></span><div class="rqzm" role="group" aria-label="ย่อขยายแผนผัง"><button type="button" data-rjz="-" aria-label="ย่อ" title="ย่อ (Ctrl + เลื่อนล้อเมาส์)">${ic("minus")}</button><button type="button" data-rjz="1" id="rjZl" title="กลับ 100%">${Math.round(rjZ * 100)}%</button><button type="button" data-rjz="+" aria-label="ขยาย" title="ขยาย">${ic("plus")}</button><button type="button" data-rjz="fit" title="ย่อให้เห็นทั้งผังในจอเดียว">พอดีจอ</button></div><div class="rqseg" role="group" aria-label="ตัวกรองแผนผัง"><button type="button" data-rjtf="all" class="${rjTF === "all" ? "on" : ""}" aria-pressed="${rjTF === "all"}">ทั้งหมด</button><button type="button" data-rjtf="bad" class="${rjTF === "bad" ? "on" : ""}" aria-pressed="${rjTF === "bad"}">มีปัญหา${nBad ? `<b>${nBad}</b>` : ""}</button></div></div>
    <div class="rqtp" style="zoom:${rjZ}"><div class="rqc1"><div class="rqnd"><span class="rqhd"><span class="rqic">${ic("globe")}</span><span><b>อินเทอร์เน็ต</b><small>${wan ? "WAN " + esc(wan) : "—"}</small></span></span><span class="rqkv"><span>↓ รับตอนนี้</span><span>${fmtRate(rx)}</span><span>↑ ส่งตอนนี้</span><span>${fmtRate(tx)}</span></span></div></div><div class="rqc2">${coreH}</div><div class="rqlanes">${lanesH}</div></div>
    <div class="rqtf"><span><i class="g"></i>ออนไลน์</span><span><i class="m"></i>มีเครื่องสัญญาณอ่อน</span><span><i class="w"></i>หลุด</span><span>แถบสี = คุณภาพสัญญาณของเครื่องที่ต่อ (ดี / พอใช้ / อ่อน)</span><span class="sp"></span><span>${hasFl ? "จัดกลุ่มตามชั้นจากชื่อ AP · " : ""}กดอุปกรณ์เพื่อดูรายละเอียด</span></div></section>
    <section class="pcard ndetail rjdet2" id="rjDet" ${rjDet ? "" : "hidden"}>${rjDet ? rjDetHtml(s) : ""}</section>`;
}
function rjOpenDet(sn) {
  rjDet = rjDet === sn ? "" : sn; rjPortSel = ""; renderRj(); if (!rjDet) return;
  const el = $("#rjDet"); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  const s = rjSites().find((x) => String(x.id) === rjSite), c = rjDetC[sn];
  if (s && (!c || Date.now() - c.at > 60000)) rjLoadDet(s, sn);
}
async function rjLoadDet(s, sn) {
  rjDetC[sn] = { at: Date.now(), loading: true }; const p = $("#rjDet"); if (p && rjDet === sn) p.innerHTML = rjDetHtml(s);
  try { const r = await api("/api/ruijie", { dev: sn, group: s.id }); rjDetC[sn] = { at: Date.now(), r }; } catch (e) { rjDetC[sn] = { at: Date.now(), err: e.message }; }
  const q = $("#rjDet"), s2 = rjSites().find((x) => String(x.id) === rjSite); if (q && rjDet === sn && s2) q.innerHTML = rjDetHtml(s2);
}
function rjLinkPorts(s, d) {
  let h = "";
  const f = s.devices.length && rtFind(rjTopoOf(s), d.sn);
  if (f && f.par) { const p = f.par, pd = s.devices.find((x) => x.sn === p.sn), pn = p.type === "out" ? "อินเทอร์เน็ต" : (pd && pd.name) || p.name;
    const real = !!(s.topo && (s.topo.kids || []).length);
    const L = (n2, m2, ic2, sn2) => `<div class="rtle">${sn2 ? `<button type="button" class="rtli" data-rjdev="${esc(sn2)}" title="เปิด ${esc(n2)}">` : `<span class="rtli">`}<span class="i">${ic(ic2)}</span><span><b>${esc(n2)}</b><small>${esc(m2 || "")}</small></span>${sn2 ? "</button>" : "</span>"}</div>`;
    const pIc = p.type === "out" ? "globe" : p.type === "ap" ? "wifi" : p.type === "gateway" ? "globe" : "lan", dIc = d.type === "ap" ? "wifi" : d.type === "gateway" ? "globe" : "lan";
    h += `<div class="rqblk"><h4>ลิงก์ที่เชื่อมอยู่${real ? "" : ` <small>ประมาณจากชื่ออุปกรณ์</small>`}</h4><div class="rtlink">${L(d.name, d.model, dIc, "")}<div class="ln ${d.online ? "" : "off"} ${f.n.wl ? "wl" : ""}">${f.n.up ? `<span>${esc(f.n.up)}</span>` : ""}<i></i>${f.n.pp ? `<span>${esc(f.n.pp)}</span>` : ""}</div>${L(pn, (pd && pd.model) || p.model || (p.type === "out" ? "ทางออกเน็ต" : ""), pIc, p.sn || "")}</div>${(f.n.kids || []).length ? `<div class="fine" style="margin-top:8px">ต่อลงไปอีก ${f.n.kids.length} อุปกรณ์: ${f.n.kids.slice(0, 6).map((k) => esc(k.name)).join(", ")}${f.n.kids.length > 6 ? "…" : ""}</div>` : ""}</div>`; }
  const ps = (s.ports || {})[d.sn];
  if (ps && ps.length) { const pk = (x) => String(x || "").replace(/-\d+$/, "").replace(/\s+/g, "").toLowerCase(), kb = {}; if (f) (f.n.kids || []).forEach((k) => { if (k.pp) kb[pk(k.pp)] = k.name; }); if (f && f.n.up && f.par) kb[pk(f.n.up)] = "↑ " + (f.par.type === "out" ? "อินเทอร์เน็ต" : f.par.name);
    const kidBy = new Proxy({}, { get: (_, k) => kb[pk(k)] });
    const cls = (p) => (!p.enable ? "dis" : !p.up ? "" : /^(10|100)M$/i.test(p.speed || "") ? "slow" : "on");
    const top = ps.filter((_, i) => i % 2 === 0), bot = ps.filter((_, i) => i % 2 === 1);
    const cell = (p) => `<span class="pt ${cls(p)}" title="${esc(p.name)} · ${p.up ? esc(p.speed || "เชื่อมต่อ") : p.enable ? "ไม่ได้เสียบ" : "ปิดใช้งาน"}${kidBy[p.name] ? " · " + esc(kidBy[p.name]) : ""}"><i>${esc((p.name || "").replace(/^Port\s*/i, "").replace(/^Gi/i, ""))}</i></span>`;
    h += `<div class="rqblk"><h4>พอร์ต <small>ใช้ ${ps.filter((p) => p.up).length}/${ps.length}</small></h4><div class="rtface"><div>${top.map(cell).join("")}</div><div>${bot.map(cell).join("")}</div></div><div class="rtplg"><span><i class="on"></i>1G ขึ้นไป</span><span><i class="slow"></i>ช้ากว่า 1G</span><span><i></i>ว่าง</span><span><i class="dis"></i>ปิดใช้งาน</span></div>
      <div class="ntbw"><table class="ntbl rqcl"><thead><tr><th>พอร์ต</th><th>ต่อกับ</th><th>ความเร็ว</th><th>สถานะ</th></tr></thead><tbody>${ps.filter((p) => p.up || kidBy[p.name]).map((p) => `<tr><td class="mono">${esc(p.name)}</td><td>${esc(kidBy[p.name] || "มีอุปกรณ์ (ไม่รู้ชื่อ)")}</td><td class="mono">${esc(p.speed || "—")}</td><td>${p.up ? `<span class="wchip ok">เชื่อมต่อ</span>` : `<span class="wchip bad">ไม่ได้เชื่อม</span>`}</td></tr>`).join("") || `<tr><td colspan="4" class="fine">ไม่มีพอร์ตที่ใช้งาน</td></tr>`}</tbody></table></div></div>`; }
  return h;
}
function rjDetHtml(s) {
  const d = s.devices.find((x) => x.sn === rjDet); if (!d) return "";
  const C = rjDetC[d.sn] || {}, R = C.r || {}, cpu = (R.cpu && R.cpu.ok && R.cpu.data) || null, logs = (R.logs && R.logs.ok && Array.isArray(R.logs.data) && R.logs.data) || [], flow = (R.flow && R.flow.ok && Array.isArray(R.flow.data) && R.flow.data) || [];
  const cs = s.clients.filter((c) => c.devSn === d.sn).sort((a, b) => rjUse(b) - rjUse(a) || (b.down + b.up) - (a.down + a.up));
  const num = (v) => (v == null || v === "" || isNaN(+v) ? null : +v), ld = C.loading ? "กำลังโหลด…" : "—";
  const lt = (l) => String(l.logType || l.logtype || "").toLowerCase(), ldet = (l) => String(l.logDetail || l.logdetail || ""), lat = (l) => num(l.operateTime) || 0;
  const evs = logs.slice().sort((a, b) => lat(b) - lat(a)), kind = (l) => (lt(l).includes("reboot") || lt(l).includes("restart") || /restart|reboot/i.test(ldet(l)) ? "rs" : /offline/i.test(ldet(l)) || lt(l) === "offline" ? "o" : /online/i.test(ldet(l)) || lt(l) === "online" ? "on" : "x");
  const lastOn = d.online ? evs.find((l) => kind(l) === "on") : null;
  const durT = (ms) => { const m = Math.floor(ms / 60000); return m >= 1440 ? `${Math.floor(m / 1440)} วัน ${Math.floor((m % 1440) / 60)} ชม.` : m >= 60 ? `${Math.floor(m / 60)} ชม. ${m % 60} นาที` : `${m} นาที`; };
  const pc = num(cpu && cpu.cpuRate), pm = num(cpu && cpu.memoryRate), pf = num(cpu && cpu.flashRate);
  const T = s.devices.length ? rjTopoOf(s) : null, f = T && rtFind(T, d.sn), real = !!(s.topo && (s.topo.kids || []).length);
  const par = f && f.par, pd = par && s.devices.find((x) => x.sn === par.sn), parName = par ? (par.type === "out" ? "อินเทอร์เน็ต" : (pd && pd.name) || par.name) : "";
  const upTxt = par ? `${par.sn ? `<button type="button" class="rjlk" data-rjdev="${esc(par.sn)}">${esc(parName)}</button>` : esc(parName)}${f.n.pp ? " · " + esc(f.n.pp) : ""}${f.n.up ? " ↔ " + esc(f.n.up) : ""}${real ? "" : ' <span class="fine">(ประมาณ)</span>'}` : "—";
  const st = !d.online ? `<span class="wchip bad">หลุด${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""}</span>` : `<span class="wchip ok">ปกติ</span>`;
  const kv = (k, v) => `<div><span>${k}</span><b>${v}</b></div>`;
  // กราฟ 24 ชม. (ขนาดพอดีคอลัมน์)
  const fx = flow.map((x) => ({ t: num(x.timeStamp) || 0, rx: num(x.rxBytes) || 0, tx: num(x.txBytes) || 0 })).filter((x) => x.t).sort((a, b) => a.t - b.t);
  const trx = fx.reduce((a, x) => a + x.rx, 0), ttx = fx.reduce((a, x) => a + x.tx, 0); let chart = "";
  if (fx.length > 1 && trx + ttx > 0) { const W = 460, H = 170, mx = Math.max(1, ...fx.map((x) => Math.max(x.rx, x.tx))) * 1.1, t0 = fx[0].t, t1 = fx[fx.length - 1].t, X = (t) => 48 + ((t - t0) / Math.max(1, t1 - t0)) * (W - 56), Y = (v) => H - 22 - (v / mx) * (H - 34), hh = (t) => new Date(t).toLocaleTimeString("th-TH", { hour: "2-digit", minute: "2-digit" }), pts = (k) => fx.map((x) => `${X(x.t).toFixed(1)},${Y(x[k]).toFixed(1)}`).join(" ");
    let g = ""; [0, 0.5, 1].forEach((p) => { const v = (mx / 1.1) * p; g += `<line x1="48" x2="${W - 8}" y1="${Y(v)}" y2="${Y(v)}" class="lcg"/><text x="42" y="${Y(v) + 4}" text-anchor="end" class="lct">${fmtBytes(v).replace(" ", "")}</text>`; });
    [0, 0.5, 1].forEach((p, i) => { const t = t0 + (t1 - t0) * p; g += `<text x="${X(t)}" y="${H - 5}" text-anchor="${i === 0 ? "start" : i === 2 ? "end" : "middle"}" class="lct">${hh(t)}</text>`; });
    g += `<polygon points="${X(t0)},${Y(0)} ${pts("rx")} ${X(t1)},${Y(0)}" fill="#3b6cff" opacity=".12"/><polyline points="${pts("rx")}" fill="none" stroke="#3b6cff" stroke-width="2"/><polyline points="${pts("tx")}" fill="none" stroke="#0d9488" stroke-width="2"/>`;
    chart = `<h4>ทราฟฟิกที่ผ่าน <span class="fine">24 ชม. · รับ ${fmtBytes(trx)} · ส่ง ${fmtBytes(ttx)}</span></h4><div class="lcw"><svg class="rjlc" viewBox="0 0 ${W} ${H}" role="img" aria-label="กราฟทราฟฟิก 24 ชั่วโมง">${g}</svg></div>`; }
  // พอร์ต (หน้าตาแบบ Omada)
  const ps = (s.ports || {})[d.sn] || [], pk = (x) => String(x || "").replace(/-\d+$/, "").replace(/\s+/g, "").toLowerCase(), kb = {};
  const kbs = {}; if (f) (f.n.kids || []).forEach((k) => { if (k.pp) { kb[pk(k.pp)] = k.name; kbs[pk(k.pp)] = k.sn || ""; } }); if (f && f.n.up && par) { kb[pk(f.n.up)] = "↑ " + parName; kbs[pk(f.n.up)] = par.sn || ""; }
  const short = (n) => String(n || "").replace(/^Port\s*/i, "").replace(/^Gi/i, "");
  const spd = (x) => { const m = String(x || "").match(/(\d+)\s*([MG])/i); return m ? +m[1] * (m[2].toUpperCase() === "G" ? 1000 : 1) : 0; };
  let mid = "";
  if (d.type !== "ap" && ps.length) {
    const od = { model: d.model, mac: "rj", online: d.online, poeW: 0, ports: ps.map((p) => ({ port: short(p.name), up: p.up, speed: spd(p.speed), peer: kb[pk(p.name)] || "" })) };
    mid = `<h4>พอร์ต <span class="fine">ใช้ ${ps.filter((p) => p.up).length}/${ps.length}</span></h4>${swPanel(od).replace(/minmax\(44px,54px\)/, ps.length > 12 ? "minmax(26px,32px)" : "minmax(44px,54px)").replace(/data-nport="rj\|([^"]*)"/g, (m, n) => `data-rjport="${n}"`).replace(/class="swpt ([^"]*)"([^>]*data-rjport="([^"]*)")/g, (m, c, rest, n) => `class="swpt ${c} ${n === rjPortSel ? "sel" : ""}"${rest}`).replace(/<span class="fine">ไฟกะพริบ[^<]*<\/span>/, "").replace(/<span>[^<]*<svg[^>]*>[\s\S]*?<\/svg>[^<]*จ่ายไฟ PoE<\/span>/, "").replace(/<br>PoE [\d.]+ W/, "")}
      ${(() => { const p = ps.find((x) => short(x.name) === rjPortSel); if (!p) return `<p class="fine swp-hint">กดพอร์ตบนหน้าเครื่องหรือในตารางเพื่อดูรายละเอียด</p>`; const k = pk(p.name), nm = kb[k], sn = kbs[k], od = sn && s.devices.find((x) => x.sn === sn), sp = spd(p.speed), ncl = od ? (s.clients || []).filter((c) => c.devSn === od.sn).length : 0, md = /fib|opt|sfp/i.test(p.medium || "") ? "ไฟเบอร์ (SFP)" : p.medium ? "สาย LAN (ทองแดง)" : "";
        return `<div class="pinfo"><span class="pn ${p.up ? (sp >= 1000 || !sp ? "g" : "m") : ""}">${esc(short(p.name))}</span><div class="pkv"><div><span>ต่อกับ</span><b>${od ? `<a href="#" data-rjdev="${esc(od.sn)}">${esc(od.name)}</a>` : nm ? esc(nm) : p.up ? "มีอุปกรณ์ (ไม่รู้ชื่อ)" : "ว่าง"}</b></div><div><span>ความเร็วลิงก์</span><b class="mono">${p.up ? esc(p.speed || "—") : "—"}</b></div><div><span>สถานะ</span><b>${!p.enable ? '<span class="bad-t">ปิดพอร์ตไว้</span>' : p.up ? '<span class="ok-t">เชื่อมต่อ</span>' : "ไม่ได้เสียบสาย"}</b></div>${md ? `<div><span>ชนิดสาย</span><b>${md}</b></div>` : ""}${od ? `<div><span>เครื่องที่ต่อผ่านพอร์ตนี้</span><b class="mono">${(od.clients ?? ncl) || 0}</b></div>` : ""}<div><span>ชื่อพอร์ตใน Ruijie</span><b class="mono">${esc(p.name)}</b></div></div>
          ${p.up && sp && sp < 1000 ? `<span class="wchip mid">ช้ากว่า 1G · เช็กสาย / หัว RJ45</span>` : ""}${od && !od.online ? `<span class="wchip bad">${esc(od.name)} หลุดอยู่</span>` : ""}</div>`; })()}
      <div class="dtbl"><table class="ptbl"><thead><tr><th>พอร์ต</th><th>ต่อกับ</th><th>ลิงก์</th><th>สถานะ</th></tr></thead><tbody>${ps.filter((p) => p.up || kb[pk(p.name)] || short(p.name) === rjPortSel).map((p) => `<tr class="clk ${p.up ? "" : "off"} ${short(p.name) === rjPortSel ? "sel" : ""}" data-rjport="${esc(short(p.name))}" tabindex="0"><td class="mono">${esc(short(p.name))}</td><td><b>${esc(kb[pk(p.name)] || "มีอุปกรณ์ (ไม่รู้ชื่อ)")}</b></td><td class="mono ${p.up && spd(p.speed) && spd(p.speed) < 1000 ? "warn-t" : ""}">${p.up ? esc(p.speed || "—") : "—"}</td><td>${p.up ? `<span class="wchip ok">เชื่อมต่อ</span>` : `<span class="wchip bad">ไม่ได้เชื่อม</span>`}</td></tr>`).join("") || `<tr><td colspan="4" class="fine">ไม่มีพอร์ตที่ใช้งาน</td></tr>`}</tbody></table></div>`;
  } else if (d.type === "ap") {
    const wq = cs.filter((c) => c.wifi && c.rssi), qn = (k) => wq.filter((c) => rjQual(c.rssi) === k).length, b5 = cs.filter((c) => /5/.test(c.band || "")).length, b2 = cs.filter((c) => c.wifi && /2\.?4/.test(c.band || "")).length;
    const ss = [...new Set(cs.map((c) => c.ssid).filter(Boolean))];
    mid = `<h4>สัญญาณเครื่องที่ต่อ</h4><div class="dtbl"><table class="ptbl"><thead><tr><th>ระดับ</th><th>เกณฑ์</th><th>เครื่อง</th></tr></thead><tbody><tr><td><b class="ok-t">ดี</b></td><td class="mono">≥ −65 dBm</td><td class="mono">${qn("g")}</td></tr><tr><td><b class="warn-t">พอใช้</b></td><td class="mono">−65 ถึง −75</td><td class="mono">${qn("m")}</td></tr><tr><td><b class="bad-t">อ่อน</b></td><td class="mono">&lt; −75 dBm</td><td class="mono">${qn("w")}</td></tr></tbody></table></div>
      <h4>ย่านความถี่</h4><div class="dkv">${kv("5 GHz", b5 + " เครื่อง")}${kv("2.4 GHz", b2 + " เครื่อง")}${kv("ชื่อ Wi-Fi", esc(ss.join(", ") || "—"))}${kv("ช่องสัญญาณ / กำลังส่ง", '<span class="fine">Ruijie ไม่ส่งข้อมูลนี้</span>')}</div>`;
  } else mid = `<h4>พอร์ต</h4><p class="fine">${C.loading ? "กำลังโหลด…" : "ยังไม่มีข้อมูลพอร์ต"}</p>`;
  const kTh = { rs: "รีสตาร์ต", o: "หลุด", on: "กลับมาออนไลน์", x: "" }, kC = { rs: "#f59e0b", o: "var(--bad)", on: "var(--ok)", x: "var(--t4)" };
  const evH = R.logs && !R.logs.ok ? `<p class="fine">ดึงไม่ได้: ${esc(R.logs.err || "")}</p>` : evs.length ? evs.slice(0, 8).map((l) => `<div class="pev"><span class="d" style="background:${kC[kind(l)]}"></span><span><b>${esc(kTh[kind(l)] || ldet(l) || lt(l))}</b></span><span class="fine">${lat(l) ? esc(new Date(lat(l)).toLocaleString("th-TH", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })) : ""}</span></div>`).join("") : `<p class="fine">${C.loading ? "กำลังโหลด…" : "ไม่มีใน 7 วัน"}</p>`;
  const clH = cs.map((c) => `<div class="pcl"><span class="pp">${c.wifi ? (c.rssi ? c.rssi + " dBm" : "Wi-Fi") : "สาย"}</span><span><b>${esc(c.name)}</b><small>${esc(c.ip || c.mac)}${c.wifi && c.band ? " · " + esc(c.band) : ""}${rjUse(c) ? " · ตอนนี้ " + fmtRate(rjUse(c)) : ""}</small></span><span class="mono">${fmtBytes((c.down || 0) + (c.up || 0))}</span></div>`).join("") || `<p class="fine">${d.online ? "ไม่มีเครื่องต่ออยู่ตอนนี้" : "อุปกรณ์หลุดอยู่"}</p>`;
  return `<div class="dhd"><span class="pic">${ic(d.type === "ap" ? "wifi" : d.type === "gateway" ? "globe" : "lan")}</span><div><b>${esc(d.name)}</b><small>${esc(d.model)} · ${cpy(d.ip)} ${cpy(d.mac)} ${cpy(d.sn)}</small></div>${st}<span class="sp"></span><button type="button" class="ghost sm" data-rjdetref>${ic("refresh")}รีเฟรช</button><button type="button" class="ghost sm" data-rjopenweb>${ic("ext")}เปิดใน Ruijie</button><button type="button" class="nx" data-rjdetx aria-label="ปิด">${ic("x")}</button></div>${detTabs(detTab, d.type === "ap" ? "สัญญาณ" : "พอร์ต")}
    ${!d.online ? `<div class="pwarn">หลุดมา${d.lastSeen ? " " + esc(ago(new Date(d.lastSeen).toISOString())) : ""} · ไปเช็กปลั๊กไฟ / สาย LAN${par && par.sn ? ` ที่ ${esc(parName)}${f.n.pp ? " " + esc(f.n.pp) : ""}` : ""}</div>` : ""}
    <div class="dgrid" data-dtab="${detTab}">
      <div class="dcol"><div class="dkv">${kv("ต่อขึ้นไปที่", upTxt)}${kv("ออนไลน์ต่อเนื่อง", d.online ? (lastOn ? durT(Date.now() - lat(lastOn)) : C.loading ? "กำลังโหลด…" : "เกิน 7 วัน") : "—")}${kv("CPU / RAM", pc == null ? ld : `${+pc.toFixed(1)}% / ${pm == null ? "—" : Math.round(pm) + "%"}`)}${pf != null ? kv("Flash", Math.round(pf) + "%") : ""}${kv("เครื่องที่ต่อ", d.online ? String(cs.length) : "—")}${kv("เฟิร์มแวร์", esc(d.fw || "—"))}${kv("SN", `<span class="mono">${esc(d.sn)}</span>`)}</div>${chart}</div>
      <div class="dcol">${mid}</div>
      <div class="dcol"><h4>เครื่องที่ต่ออยู่ ${cs.length}</h4>${clH}<h4>ออนไลน์ 24 ชม.</h4>${onlineStrip(((rj.snap || {}).events || []).filter((e) => e.sn === d.sn), d.online)}<h4>เหตุการณ์ล่าสุด <span class="fine">7 วัน</span></h4>${evH}</div>
    </div>`;
}
// ---------- ผังต้นไม้แบบ Ruijie (ลากเลื่อน / ซูม / กลุ่ม AP) ----------
let rtV = { k: 1, x: 16, y: 56, site: "", fitted: false }, rtX = new Set(), rtFull = false, rtPorts = ls("rd.rtports", "1") === "1", rtDrag = null;
function rtFind(n, sn, par) { if (n.sn === sn) return { n, par }; for (const k of n.kids || []) { const r = rtFind(k, sn, n); if (r) return r; } return null; }
function rtLayout(s) {
  const NW = 196, NH = 66, GX = 22, GY = 104, COLS = 4, RP = NH + 70, cl = s.clients, devBy = {}; s.devices.forEach((d) => (devBy[d.sn] = d));
  const cOf = (sn) => cl.filter((c) => c.devSn === sn);
  const build = (n, pkey) => {
    const node = { ...n, kids: [] }; const ks = n.kids || [], key = n.sn || pkey + "/" + n.name;
    const apLeaves = ks.filter((k) => k.type === "ap" && !(k.kids || []).length), rest = ks.filter((k) => !apLeaves.includes(k));
    rest.forEach((k) => node.kids.push(build(k, key)));
    if (apLeaves.length) {
      if (apLeaves.length > 1 && !rtX.has(key)) node.kids.push({ type: "apg", key, aps: apLeaves, name: "AP กลุ่ม", kids: [], pp: `Port ${apLeaves.map((a) => (a.pp || "").replace(/^Port\s*/i, "")).filter(Boolean).slice(0, 3).join(",")}${apLeaves.length > 3 ? "…" : ""}`, up: "WAN" });
      else if (apLeaves.length > COLS) node.kids.push({ type: "apblock", aps: apLeaves.map((k) => build(k, key)), kids: [] });
      else apLeaves.forEach((k) => node.kids.push(build(k, key)));
      if (apLeaves.length > 1 && rtX.has(key)) node.colKey = key;
    }
    return node;
  };
  const root = build(s.topo, "root");
  const wOf = (n) => (n.type === "apblock" ? Math.min(COLS, n.aps.length) * (NW + GX) - GX + 22 : NW);
  let cx = 0;
  const place = (n, y) => { n.y = y; n.w = wOf(n);
    if (n.type === "apblock") { n.x = cx; cx += n.w + GX; n.aps.forEach((a, i) => { a.x = n.x + 22 + (i % COLS) * (NW + GX); a.y = y + Math.floor(i / COLS) * RP; a.w = NW; a.kids = []; }); n.h = Math.ceil(n.aps.length / COLS) * RP - (RP - NH); return; }
    if (!n.kids.length) { n.x = cx; cx += NW + GX; return; }
    n.kids.forEach((k) => place(k, y + NH + GY)); const c0 = n.kids[0], c1 = n.kids[n.kids.length - 1], ctr = (k) => (k.type === "apblock" ? k.x + 11 : k.x + NW / 2);
    n.x = (ctr(c0) + ctr(c1)) / 2 - NW / 2; };
  place(root, 0);
  const all = []; const walk = (n, p) => { n.par = p; all.push(n); if (n.type === "apblock") n.aps.forEach((a) => { a.par = n; all.push(a); }); n.kids.forEach((k) => walk(k, n)); }; walk(root, null);
  const minX = Math.min(...all.map((n) => n.x)); if (minX < 0) all.forEach((n) => (n.x -= minX));
  const W = Math.max(...all.map((n) => n.x + (n.w || NW))), H = Math.max(...all.map((n) => n.y + (n.h || NH)));
  return { root, all, W, H, NW, NH, RP, devBy, cOf };
}
function rtNodeHtml(L, n, s) {
  if (n.type === "apblock") return "";
  const { NW, NH, devBy, cOf } = L, pos = `style="left:${n.x}px;top:${n.y}px;width:${NW}px;height:${NH}px"`;
  if (n.type === "out") { const wan = (s.devices.find((d) => d.wanIp) || {}).wanIp || ""; return `<div class="rtn t-out" ${pos}><span class="rti">${ic("globe")}</span><span class="rtt"><b>อินเทอร์เน็ต</b><small>${wan ? "WAN " + esc(wan) : "ทางออกเน็ต"}</small></span></div>`; }
  if (n.type === "apg") {
    const on = n.aps.filter((a) => (devBy[a.sn] || a).online).length, cs = n.aps.flatMap((a) => cOf(a.sn)), wk = cs.filter((c) => c.wifi && c.rssi && c.rssi < -75).length, st = !on ? "off" : on < n.aps.length ? "part" : wk ? "warn" : "";
    return `<button type="button" class="rtn apg ${st}" ${pos} data-rtx="${esc(n.key)}" title="กดเพื่อแสดง AP ทีละตัว"><span class="rti">${ic("wifi")}<em>${n.aps.length}</em></span><span class="rtt"><b>AP กลุ่ม</b><small>${on}/${n.aps.length} ออนไลน์ · ${cs.length} เครื่อง</small></span><span class="rtst"></span></button>`;
  }
  const d = devBy[n.sn] || {}, online = d.sn ? d.online : n.online, cs = cOf(n.sn), wk = cs.filter((c) => c.wifi && c.rssi && c.rssi < -75).length;
  const ports = (s.ports || {})[n.sn], sub = n.type === "switch" && ports ? `${ports.filter((p) => p.up).length}/${ports.length} พอร์ต` : n.type === "gateway" ? esc(d.wanIp || n.ip || n.model || "") : `${online ? cs.length : "—"} เครื่อง`;
  const st = !online ? "off" : wk ? "warn" : "";
  return `<button type="button" class="rtn t-${n.type} ${st} ${rjDet === n.sn ? "sel" : ""}" ${pos} data-rjdev="${esc(n.sn)}" title="${esc(n.name)} · ${esc(n.model || d.model || "")} · ${esc(d.ip || n.ip || "")}"><span class="rti">${ic(n.type === "ap" ? "wifi" : n.type === "gateway" ? "globe" : "lan")}</span><span class="rtt"><b>${esc(d.name || n.name)}</b><small>${esc(n.model || d.model || "")}${sub ? " · " + sub : ""}</small></span><span class="rtst"></span></button>`;
}
function rtHtml(s) {
  const L = rtLayout(s), { NW, NH } = L; let edges = "", labels = "";
  const offOf = (n) => { const d = L.devBy[n.sn]; return n.type === "apg" ? n.aps.every((a) => !(L.devBy[a.sn] || a).online) : d ? !d.online : n.online === false; };
  const lab = (n, x, y) => { if (n.pp) labels += `<span class="rtl" style="left:${x + 5}px;top:${y}px">${ic("link")}${esc(n.pp)}</span>`; if (n.up) labels += `<span class="rtl" style="left:${x + 5}px;top:${y + 22}px">${ic("link")}${esc(n.up)}</span>`; };
  L.all.forEach((n) => { if (!n.par) return; const p = n.par;
    if (p.type === "apblock") { const i = p.aps.indexOf(n), bus = n.y - 52, sx = p.x + 11, x2 = n.x + NW / 2; if (i % 4 === 0) { const last = p.aps[Math.min(p.aps.length - 1, i + 3)]; edges += `<path d="M${sx} ${bus}H${last.x + NW / 2}"/>`; } edges += `<path d="M${x2} ${bus}V${n.y}" class="${offOf(n) ? "off" : n.wl ? "wl" : ""}"/>`; lab(n, x2, bus + 6); return; }
    const x1 = p.x + NW / 2, y1 = p.y + NH, my = y1 + 22;
    if (n.type === "apblock") { const lastBus = n.aps[n.aps.length - 1].y - 52, sx = n.x + 11; edges += `<path d="M${x1} ${y1}V${my}H${sx}V${lastBus}"/>`; return; }
    const x2 = n.x + NW / 2, y2 = n.y;
    edges += `<path d="M${x1} ${y1}V${my}H${x2}V${y2}" class="${offOf(n) ? "off" : n.wl ? "wl" : ""}"/>`;
    lab(n, x2, my + 10);
  });
  const col = L.all.filter((n) => n.colKey).map((n) => `<button type="button" class="rtcol" style="left:${n.x + NW / 2 - 13}px;top:${n.y + NH + 8}px" data-rtx="${esc(n.colKey)}" title="ย่อ AP กลับเป็นกลุ่ม" aria-label="ย่อกลุ่ม AP">${ic("chev")}</button>`).join("");
  return { L, html: `<svg class="rte" width="${L.W}" height="${L.H}" aria-hidden="true">${edges}</svg>${labels}${L.all.map((n) => rtNodeHtml(L, n, s)).join("")}${col}` };
}
function rtApply() { const cv = $("#rtcv"), z = $("#rtZl"); if (cv) cv.style.transform = `translate(${rtV.x}px,${rtV.y}px) scale(${rtV.k})`; if (z) z.textContent = Math.round(rtV.k * 100) + "%";  mmUpdate("rt"); }
function rtFit() { const vp = $("#rtvp"), cv = $("#rtcv"); if (!vp || !cv) return; const W = +cv.dataset.w, H = +cv.dataset.h, r = vp.getBoundingClientRect(), T = 64, B = 56; const k = Math.min(1, Math.max(0.8, Math.min((r.width - 48) / W, (r.height - T - B) / H))); rtV.k = k; rtV.x = W * k <= r.width ? (r.width - W * k) / 2 : Math.min(24, Math.max(r.width - W * k - 24, r.width / 2 - L0(cv) * k)); rtV.y = T + Math.max(0, (r.height - T - B - H * k) / 2); rtApply(); }
const L0 = (cv) => { const t = cv.querySelector(".t-out, .rtn"); return t ? t.offsetLeft + t.offsetWidth / 2 : 0; };
function rtZoomAt(f, cx, cy) { const k = Math.min(2.5, Math.max(0.15, rtV.k * f)); rtV.x = cx - ((cx - rtV.x) * k) / rtV.k; rtV.y = cy - ((cy - rtV.y) * k) / rtV.k; rtV.k = k; rtApply(); }
function rtFocus(sn) { const vp = $("#rtvp"), el = $(`#rtcv [data-rjdev="${CSS.escape(sn)}"]`); if (!vp || !el) return false; const r = vp.getBoundingClientRect(); rtV.k = Math.max(rtV.k, 0.8); rtV.x = r.width / 2 - (el.offsetLeft + el.offsetWidth / 2) * rtV.k; rtV.y = r.height / 2 - (el.offsetTop + el.offsetHeight / 2) * rtV.k; rtApply(); el.classList.add("flash"); setTimeout(() => el.classList.remove("flash"), 1600); return true; }
// ผังประมาณจากชื่ออุปกรณ์ (ใช้เมื่อ Ruijie ไม่ส่งผังจริงให้บัญชีนี้): เน็ต → เราเตอร์ → Switch เรียงตามชั้น → AP ชั้นเดียวกัน
function rjInferTopo(s) {
  const fl = (d) => { const m = (d.name || "").match(/FL[-_ ]?(\d+)/i); return m ? +m[1] : null; };
  const nd = (d) => ({ name: d.name, type: d.type, sn: d.sn, model: d.model, online: d.online, ip: d.ip, kids: [] });
  const by = (a, b) => (fl(a) ?? 999) - (fl(b) ?? 999) || (a.name || "").localeCompare(b.name || "", "th", { numeric: true });
  const gws = s.devices.filter((d) => d.type === "gateway").sort(by).map(nd), sws = s.devices.filter((d) => d.type === "switch").sort(by), aps = s.devices.filter((d) => d.type === "ap").sort(by);
  const root = { name: "Egress", type: "out", online: true, kids: [] }, top = gws[0] || root; if (gws.length) root.kids.push(...gws);
  const swN = sws.map(nd), chain = sws.length > 1 && sws.every((d) => fl(d) != null);
  swN.forEach((n, i) => (chain && i ? swN[i - 1] : top).kids.push(n));
  aps.forEach((a) => { const f = fl(a), i = sws.findIndex((w) => fl(w) === f); (i >= 0 ? swN[i] : swN[0] || top).kids.push(nd(a)); });
  return root;
}
const rjTopoOf = (s) => (s.topo && (s.topo.kids || []).length ? s.topo : rjInferTopo(s));
function rjTreeSec(s) {
  const real = !!(s.topo && (s.topo.kids || []).length); s = { ...s, topo: rjTopoOf(s) };
  const { L, html } = rtHtml(s), ds = s.devices, cl = s.clients, aps = ds.filter((d) => d.type === "ap"), core = ds.filter((d) => d.type !== "ap"), nBad = ds.filter((d) => !d.online).length;
  const cnt = { bad: ds.filter((d) => !d.online || s.clients.some((c) => c.devSn === d.sn && c.wifi && c.rssi && c.rssi < -75)).length, off: nBad, gw: ds.filter((d) => d.type === "gateway").length, sw: ds.filter((d) => d.type === "switch").length, ap: aps.length };
  return `<section class="pcard ${rtFull ? "mapfull" : ""}" id="rjTopo"><div class="rqth"><h3>ผังเครือข่าย</h3>${real ? "" : `<span class="fine warn-t" title="Ruijie ไม่ส่งผังจริงให้บัญชีนี้">ผังประมาณจากชื่ออุปกรณ์</span>`}<span class="sp"></span>${mapToolbar("rt", `<button type="button" class="mtg ${rtX.size ? "on" : ""}" data-rto="aps" aria-pressed="${!!rtX.size}" title="แสดง AP ทุกตัว / รวมเป็นกลุ่ม">แยก AP</button>`)}</div>
    <div class="rtvp" id="rtvp" tabindex="0" aria-label="ผังเครือข่าย ลากเพื่อเลื่อน เลื่อนล้อเมาส์เพื่อซูม"><div class="rtcv" id="rtcv" data-w="${L.W}" data-h="${L.H}" style="width:${L.W}px;height:${L.H}px;transform:translate(${rtV.x}px,${rtV.y}px) scale(${rtV.k})">${html}</div>${mapOverlay("rt", cnt)}</div></section>
    <section class="pcard ndetail rjdet2" id="rjDet" ${rjDet ? "" : "hidden"}>${rjDet ? rjDetHtml(s) : ""}</section>`;
}
function rtWire(s) {
  const vp = $("#rtvp"); if (!vp) return; s = { ...s, topo: rjTopoOf(s) };
  if (rtV.site !== String(s.id) || !rtV.fitted) { rtV.site = String(s.id); rtV.fitted = true; requestAnimationFrame(rtFit); }
  const pts = new Map(); let pinch = 0;
  vp.onpointerdown = (e) => { if ((e.button !== 0 && e.pointerType === "mouse") || e.target.closest(".mov")) return; if (e.pointerType === "mouse") { const sel = getSelection(); if (sel) sel.removeAllRanges(); } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); rtDrag = { x: e.clientX, y: e.clientY, ox: rtV.x, oy: rtV.y, moved: false }; if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = Math.hypot(a.x - b.x, a.y - b.y); } };
  vp.onpointermove = (e) => { if (!rtDrag || !pts.has(e.pointerId)) return; pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a.x - b.x, a.y - b.y), r = vp.getBoundingClientRect(); if (pinch) rtZoomAt(d / pinch, (a.x + b.x) / 2 - r.left, (a.y + b.y) / 2 - r.top); pinch = d; rtDrag.moved = true; return; }
    const dx = e.clientX - rtDrag.x, dy = e.clientY - rtDrag.y; if (!rtDrag.moved && Math.hypot(dx, dy) < 5) return;
    if (!rtDrag.moved) { rtDrag.moved = true; vp.setPointerCapture(e.pointerId); vp.classList.add("drag"); }
    rtV.x = rtDrag.ox + dx; rtV.y = rtDrag.oy + dy; rtApply(); };
  const up = (e) => { pts.delete(e.pointerId); if (pts.size < 2) pinch = 0; if (!pts.size && rtDrag) { vp.classList.remove("drag"); if (rtDrag.moved) vp.dataset.justDragged = "1"; rtDrag = null; } };
  vp.onpointerup = up; vp.onpointercancel = up;
  vp.addEventListener("click", (e) => { if (vp.dataset.justDragged) { delete vp.dataset.justDragged; e.stopPropagation(); e.preventDefault(); } }, true);
  vp.onscroll = () => { vp.scrollTop = 0; vp.scrollLeft = 0; }; vp.ondragstart = (e) => e.preventDefault(); vp.onselectstart = (e) => e.preventDefault(); vp.onwheel = (e) => { e.preventDefault(); const r = vp.getBoundingClientRect(); rtZoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top); };
  vp.onkeydown = (e) => { const m = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] }[e.key]; if (m && e.target === vp) { e.preventDefault(); rtV.x += m[0]; rtV.y += m[1]; rtApply(); } else if ((e.key === "+" || e.key === "=") && e.target === vp) { const r = vp.getBoundingClientRect(); rtZoomAt(1.2, r.width / 2, r.height / 2); } else if (e.key === "-" && e.target === vp) { const r = vp.getBoundingClientRect(); rtZoomAt(1 / 1.2, r.width / 2, r.height / 2); } };
  const q = null; if (q) q.onchange = () => { const v = q.value.trim().toLowerCase(); if (!v) return; const d = s.devices.find((x) => x.name.toLowerCase() === v) || s.devices.find((x) => x.name.toLowerCase().includes(v) || (x.ip || "").includes(v) || x.sn.toLowerCase() === v); if (!d) return toast("ไม่พบอุปกรณ์", true);
    if (!rtFocus(d.sn)) { const f = rtFind(s.topo, d.sn); if (f && f.par) { rtX.add(f.par.sn || ""); setTimeout(() => { renderRj(); requestAnimationFrame(() => rtFocus(d.sn)); }, 0); } } };
}

let rjSort = ls("rd.rjsort", "use");
function rjRows(s) {
  const q = rjQ.toLowerCase(), use = (c) => (c.downRate || 0) + (c.upRate || 0);
  const l = s.clients.filter((c) => clOk(c) && (!rjDevF || c.devSn === rjDevF) && (!q || [c.name, c.ip, c.mac, c.devName, c.ssid].join(" ").toLowerCase().includes(q)));
  const cmp = { use: (a, b) => use(b) - use(a) || b.down + b.up - (a.down + a.up), loc: (a, b) => String(a.devName).localeCompare(String(b.devName), "th", { numeric: true }), name: (a, b) => String(a.name).localeCompare(String(b.name), "th", { numeric: true }), ip: (a, b) => String(a.ip).localeCompare(String(b.ip), undefined, { numeric: true }), sig: (a, b) => (a.wifi ? a.rssi || 0 : 1) - (b.wifi ? b.rssi || 0 : 1), tot: (a, b) => b.down + b.up - (a.down + a.up), on: (a, b) => (a.since || 9e15) - (b.since || 9e15) }[rjSort] || ((a, b) => use(b) - use(a));
  l.sort(cmp);
  clLast = { kind: "Ruijie", rows: l.map((c) => [c.name, c.ip, c.mac, c.devName || c.devSn, c.wifi ? (c.rssi ? c.rssi + " dBm" : "Wi-Fi") : "สาย", fmtRate(use(c)), (c.down || 0) + (c.up || 0), c.since ? durShort((Date.now() - c.since) / 1000) : "—"]) };
  const mx = Math.max(1, ...l.map(use)), pg = clPageSlice(l, "#rjPg");
  $$("#rjCl [data-rjsort]").forEach((b) => { const on = b.dataset.rjsort === rjSort; b.classList.toggle("on", on); const th = b.closest("th"); if (th) th.setAttribute("aria-sort", on ? "descending" : "none"); });
  return pg.out.map((c, i0) => { const i = i0 + pg.off; return `<tr><td class="rk">${i + 1}</td><td><b>${esc(c.name)}</b>${c.wifi ? `<small class="fine"> · ${esc([c.band, c.ssid].filter(Boolean).join(" "))}</small>` : ""}<small class="fine mono" style="display:block">${esc(c.mac)}</small></td><td class="mono">${esc(c.ip || "—")}</td><td><span class="nloc">${esc(c.devName || c.devSn || "—")}</span></td><td class="${c.wifi && c.rssi && c.rssi < -75 ? "warn-t" : ""}">${c.wifi ? (c.rssi ? `${c.rssi} dBm` : "—") : "สาย"}</td><td class="r"><div class="nuse2"><span class="tr"><i style="width:${(use(c) / mx) * 100}%"></i></span><b>${use(c) ? fmtRate(use(c)) : "—"}</b></div></td><td class="r mono fine">${fmtBytes((c.down || 0) + (c.up || 0))}</td><td class="r fine">${c.since ? esc(durShort((Date.now() - c.since) / 1000)) : "—"}</td></tr>`; }).join("") || `<tr><td colspan="8" class="fine">ไม่พบ</td></tr>`;
}
$("#netBrand").addEventListener("click", (e) => { const b = e.target.closest("[data-netbrand]"); if (!b) return; netBrand = b.dataset.netbrand; lsSet("rd.netbrand", netBrand); netAnimated = false; $("#netBody").innerHTML = ""; renderNet(); });
$("#netSites").addEventListener("click", (e) => { const b = e.target.closest("[data-rjsite]"); if (!b) return; e.stopImmediatePropagation(); rjSite = b.dataset.rjsite; rjDevF = ""; rjDet = ""; lsSet("rd.rjsite", rjSite); renderNet(); }, true);
$("#netBody").addEventListener("click", (e) => {
  if (!$("#rjBody")) return;
  const rx = e.target.closest("[data-rtx]"); if (rx) { const k = rx.dataset.rtx; rtX.has(k) ? rtX.delete(k) : rtX.add(k); renderRj(); return requestAnimationFrame(() => { if (k) rtFocus(k); }); }
  const ro = e.target.closest("[data-rto]"); if (ro) { const s = rjSites().find((x) => String(x.id) === rjSite);
    if (ro.dataset.rto === "ports") { rtPorts = !rtPorts; lsSet("rd.rtports", rtPorts ? "1" : "0"); }
    else if (s) { if (rtX.size) rtX.clear(); else { const w = (n) => { if ((n.kids || []).some((k) => k.type === "ap")) rtX.add(n.sn || ""); (n.kids || []).forEach(w); }; w(rjTopoOf(s)); } }
    return renderRj(); }
  const rz = e.target.closest("[data-rtz]"); if (rz) { const v = rz.dataset.rtz, vp = $("#rtvp"); if (!vp) return; const r = vp.getBoundingClientRect();
    if (v === "fit") return rtFit(); if (v === "full") { rtFull = !rtFull; renderRj(); return requestAnimationFrame(rtFit); }
    if (v === "1") return rtZoomAt(1 / rtV.k, r.width / 2, r.height / 2); return rtZoomAt(v === "+" ? 1.2 : 1 / 1.2, r.width / 2, r.height / 2); }
  const zb = e.target.closest("[data-rjz]"); if (zb) { const v = zb.dataset.rjz; return v === "fit" ? rjZFit() : rjZSet(v === "+" ? rjZ + 0.1 : v === "-" ? rjZ - 0.1 : 1); }
  const pt2 = e.target.closest("[data-rjptab]"); if (pt2) { rjPTab = pt2.dataset.rjptab; return renderRj(); }
  const tf = e.target.closest("[data-rjtf]"); if (tf) { rjTF = tf.dataset.rjtf; return renderRj(); }
  if (e.target.closest("[data-rjdetx]")) { rjDet = ""; return renderRj(); }
  { const rp = e.target.closest("[data-rjport]"); if (rp) { rjPortSel = rjPortSel === rp.dataset.rjport ? "" : rp.dataset.rjport; return renderRj(); } }
  if (e.target.closest("[data-rjopenweb]")) { api("/api/open", { what: "ruijie" }).catch((x) => toast(x.message, true)); return; }
  if (e.target.closest("[data-rjdetref]")) { const s = rjSites().find((x) => String(x.id) === rjSite); if (s && rjDet) rjLoadDet(s, rjDet); return; }
  const d = e.target.closest("[data-rjdev]"); if (d) return rjOpenDet(d.dataset.rjdev);
  if (e.target.closest("[data-rjclr]")) { rjDevF = ""; return renderRj(); }
  const j = e.target.closest("[data-rjjump]"); if (j) { const t2 = { iss: "#npan", dev: "#rjDvt", cl: "#rjCl" }[j.dataset.rjjump]; const el = $(t2); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); }
});
document.addEventListener("click", (e) => { const b = e.target.closest("[data-omz]"); if (!b) return; const v = b.dataset.omz, vp = $("#omvp"); if (!vp) return; const r = vp.getBoundingClientRect();
  if (v === "fit") return pzFit(omV); if (v === "full") { omFull = !omFull; const c = vp.closest(".nmapc"); if (c) c.classList.toggle("omfull", omFull); return requestAnimationFrame(() => pzFit(omV)); }
  if (v === "1") return pzZoomAt(omV, 1 / omV.k, r.width / 2, r.height / 2); pzZoomAt(omV, v === "+" ? 1.2 : 1 / 1.2, r.width / 2, r.height / 2); });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && omFull) { omFull = false; const c = document.querySelector(".nmapc.omfull"); if (c) c.classList.remove("omfull"); requestAnimationFrame(() => pzFit(omV)); } });
document.addEventListener("keydown", (e) => { if (e.key === "Escape" && rtFull && $("#rjTopo")) { rtFull = false; setTimeout(() => { renderRj(); requestAnimationFrame(rtFit); }, 0); } });
$("#netBody").addEventListener("wheel", (e) => { if (!(e.ctrlKey || e.metaKey) || !e.target.closest("#rjTopo .rqtp")) return; e.preventDefault(); rjZSet(rjZ + (e.deltaY < 0 ? 0.05 : -0.05)); }, { passive: false });
$("#netBody").addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("#rjBody [data-rjdev],#rjBody tr[data-rjport]")) { e.preventDefault(); e.target.click(); } });

/* ---- v1.24: ตารางอุปกรณ์ทั้งหมด (แท็บตามประเภท) ---- */
let dvT = { om: ls("rd.dvt.om", "all"), rj: ls("rd.dvt.rj", "all") }, dvQ = "", dvS = { k: "name", d: 1 }, dvLast = { kind: "", rows: [], cols: [] };
const DVTL = { gateway: "เราเตอร์", switch: "Switch", ap: "AP" };
const upTh = (u) => (u ? String(u).replace(/(\d+)\s*day\(s\)/, "$1 วัน").replace(/(\d+)h/, "$1 ชม.").replace(/\s*\d+m$/, "") : "");
function dvRowsOm(s) {
  return s.devices.map((d) => { const par = s.devices.find((x) => (x.ports || []).some((q) => q.peer === d.name)), ps = d.ports || [];
    return { id: d.mac, attr: `data-ndev="${esc(d.mac)}"`, sel: netSel === "dev:" + d.mac, name: d.name, type: d.type, model: d.model, ip: d.ip, mac: d.mac, online: d.online, warn: d.online && d.upSpeed && d.upSpeed < 1000 ? `ต่อแค่ ${d.upSpeed} Mbps` : d.upgrade ? "มีเฟิร์มแวร์ใหม่" : "", offAt: d.lastSeen,
      cl: d.clients, cpu: d.cpu, mem: d.mem, up: par ? `${par.name}${d.upPort ? " · พอร์ต " + d.upPort : ""}` : "", spd: d.upSpeed ? (d.upSpeed >= 1000 ? d.upSpeed / 1000 + "G" : d.upSpeed + "M") : "",
      ports: ps.length ? `${ps.filter((p) => p.up).length}/${ps.length}` : "", poe: d.poeW ? d.poeW.toFixed(1) + " W" : "", ch: (d.radios || []).filter((r) => r.on).map((r) => `${r.band} ช่อง ${r.ch}`).join(" · "), upt: upTh(d.uptime), fw: d.fw, wan: "" }; });
}
function dvRowsRj(s) {
  const tp = s.devices.length ? rjTopoOf(s) : null;
  return s.devices.map((d) => { const f = tp && rtFind(tp, d.sn), p = f && f.par, pd = p && s.devices.find((x) => x.sn === p.sn), pn = p ? (p.type === "out" ? "อินเทอร์เน็ต" : (pd && pd.name) || p.name) : "", ps = (s.ports || {})[d.sn] || [];
    return { id: d.sn, attr: `data-rjdev="${esc(d.sn)}"`, sel: rjDet === d.sn, name: d.name, type: d.type, model: d.model, ip: d.ip, mac: d.sn, online: d.online, warn: "", offAt: d.lastSeen,
      cl: d.clients, cpu: null, mem: null, up: pn ? `${pn}${f.n.pp ? " · " + f.n.pp : ""}` : "", spd: "", ports: ps.length ? `${ps.filter((q) => q.up).length}/${ps.length}` : "", poe: "", ch: "", upt: "", fw: d.fw, wan: d.wanIp || "" }; });
}
const DVC = {
  st: ["สถานะ", (r) => (r.online ? (r.warn ? 1 : 2) : 0), (r) => (!r.online ? `<span class="dvst off"><i></i>หลุด${r.offAt ? " " + hhmm(r.offAt) : ""}</span>` : r.warn ? `<span class="dvst warn" title="${esc(r.warn)}"><i></i>${esc(r.warn)}</span>` : `<span class="dvst"><i></i>ออนไลน์</span>`)],
  name: ["ชื่อ", (r) => r.name || "", (r) => `<b>${esc(r.name)}</b>`],
  type: ["ประเภท", (r) => r.type, (r) => `<span class="dvty">${DVTL[r.type] || esc(r.type)}</span>`],
  model: ["รุ่น", (r) => r.model || "", (r) => esc(r.model || "")],
  ip: ["IP", (r) => (r.ip || "").split(".").map((n) => n.padStart(3, "0")).join("."), (r) => `<span class="mono">${esc(r.ip || "")}</span>`],
  mac: ["MAC / SN", (r) => r.mac || "", (r) => `<span class="mono">${esc(r.mac || "")}</span>`],
  up: ["ต่อขึ้นไปที่", (r) => r.up, (r) => esc(r.up)],
  spd: ["ลิงก์", (r) => parseFloat(r.spd) * (/G/.test(r.spd) ? 1000 : 1) || 0, (r) => esc(r.spd)],
  cl: ["เครื่องที่ต่อ", (r) => (r.online ? r.cl || 0 : -1), (r) => (r.online && r.cl != null ? String(r.cl) : "")],
  cpu: ["CPU", (r) => (r.online ? r.cpu ?? -1 : -1), (r) => (r.online && r.cpu != null ? `<span class="dvbar"><i style="width:${Math.min(100, r.cpu)}%"></i></span>${r.cpu}%` : "")],
  mem: ["RAM", (r) => (r.online ? r.mem ?? -1 : -1), (r) => (r.online && r.mem != null ? `${r.mem}%` : "")],
  ports: ["พอร์ตใช้งาน", (r) => parseInt(r.ports) || 0, (r) => esc(r.ports)],
  poe: ["PoE", (r) => parseFloat(r.poe) || 0, (r) => esc(r.poe)],
  ch: ["ช่องสัญญาณ", (r) => r.ch, (r) => esc(r.ch)],
  wan: ["WAN IP", (r) => r.wan, (r) => `<span class="mono">${esc(r.wan)}</span>`],
  upt: ["ออนไลน์มา", (r) => r.upt, (r) => esc(r.upt)],
  fw: ["เฟิร์มแวร์", (r) => r.fw || "", (r) => `<span class="fine">${esc(r.fw || "")}</span>`],
};
const DVCOLS = { all: ["st", "name", "type", "model", "ip", "up", "cl", "cpu"], gateway: ["st", "name", "model", "ip", "wan", "cl", "cpu", "upt", "fw"], switch: ["st", "name", "model", "ip", "ports", "poe", "up", "spd", "cpu", "upt"], ap: ["st", "name", "model", "ip", "ch", "cl", "up", "spd", "upt"] };
function dvFilter(rows) { const q = dvQ.toLowerCase(); return rows.filter((r) => !q || [r.name, r.ip, r.mac, r.model, r.up].some((v) => String(v || "").toLowerCase().includes(q))); }
function dvBody(kind, all) {
  const tab = dvT[kind], base = all.filter((r) => tab === "all" || r.type === tab), rows = dvFilter(base);
  const cols = DVCOLS[tab].filter((c) => c === "st" || c === "name" || base.some((r) => { const v = DVC[c][2](r); return v && v.replace(/<[^>]+>/g, "").trim(); }));
  const sk = cols.includes(dvS.k) ? dvS.k : "name", g = DVC[sk][1];
  rows.sort((a, b) => { const x = g(a), y = g(b); return (typeof x === "number" && typeof y === "number" ? x - y : String(x).localeCompare(String(y), "th", { numeric: true })) * dvS.d; });
  dvLast = { kind, rows, cols };
  const th = cols.map((c) => `<th ${c === sk ? `aria-sort="${dvS.d > 0 ? "ascending" : "descending"}"` : ""}><button type="button" data-dvsort="${c}" class="${c === sk ? "on" : ""}">${DVC[c][0]}${c === sk ? (dvS.d > 0 ? " ↑" : " ↓") : ""}</button></th>`).join("");
  const tb = rows.map((r) => `<tr class="clk ${r.sel ? "sel" : ""} ${r.online ? "" : "off"}" ${r.attr} tabindex="0">${cols.map((c) => `<td>${DVC[c][2](r) || '<span class="fine">—</span>'}</td>`).join("")}</tr>`).join("") || `<tr><td colspan="${cols.length}" class="dvempty">${dvQ ? "ไม่พบอุปกรณ์ที่ค้นหา" : "ไม่มีอุปกรณ์ประเภทนี้"}</td></tr>`;
  return `<thead><tr>${th}</tr></thead><tbody>${tb}</tbody>`;
}
function dvtHtml(kind, all) {
  const n = (t) => (t === "all" ? all.length : all.filter((r) => r.type === t).length), bad = (t) => all.filter((r) => (t === "all" || r.type === t) && !r.online).length;
  const tabs = ["all", "gateway", "switch", "ap"].filter((t) => t === "all" || n(t)).map((t) => `<button type="button" data-dvtab="${t}" class="${dvT[kind] === t ? "on" : ""}" aria-pressed="${dvT[kind] === t}">${t === "all" ? "ทั้งหมด" : DVTL[t]}<b>${n(t)}</b>${bad(t) ? `<em>${bad(t)} หลุด</em>` : ""}</button>`).join("");
  if (dvT[kind] !== "all" && !n(dvT[kind])) dvT[kind] = "all";
  return `<div class="pc-h"><h3>${ic("lan")} อุปกรณ์ทั้งหมด</h3><span class="fine">กดแถวเพื่อดูรายละเอียด</span><span class="sp" style="flex:1"></span><input class="ntq dvq" type="search" placeholder="ค้นหา ชื่อ / IP / MAC / รุ่น" autocomplete="off" aria-label="ค้นหาอุปกรณ์" value="${esc(dvQ)}"><button type="button" class="mtg" data-dvcsv title="ส่งออกเป็นไฟล์ CSV">${ic("download")} CSV</button></div>
    <div class="dvtabs" role="group" aria-label="ประเภทอุปกรณ์" data-dvkind="${kind}">${tabs}</div>
    <div class="ntbw dvw"><table class="ntbl dvtbl">${dvBody(kind, all)}</table></div>`;
}
let dvAll = { om: [], rj: [] };
function dvPaint(kind, s) { const sec = $(kind === "om" ? "#omDvt" : "#rjDvt"); if (!sec) return; dvAll[kind] = kind === "om" ? dvRowsOm(s) : dvRowsRj(s);
  const q = sec.querySelector(".dvq"); if (q && document.activeElement === q) { sec.querySelector(".dvtbl").innerHTML = dvBody(kind, dvAll[kind]); return; }
  sec.innerHTML = dvtHtml(kind, dvAll[kind]); }
document.addEventListener("click", (e) => {
  const sec = e.target.closest("#omDvt,#rjDvt"); if (!sec) return; const kind = sec.id === "omDvt" ? "om" : "rj";
  const tb = e.target.closest("[data-dvtab]"); if (tb) { dvT[kind] = tb.dataset.dvtab; lsSet("rd.dvt." + kind, dvT[kind]); sec.innerHTML = dvtHtml(kind, dvAll[kind]); return; }
  const so = e.target.closest("[data-dvsort]"); if (so) { dvS = { k: so.dataset.dvsort, d: dvS.k === so.dataset.dvsort ? -dvS.d : 1 }; sec.querySelector(".dvtbl").innerHTML = dvBody(kind, dvAll[kind]); return; }
  if (e.target.closest("[data-dvcsv]")) { const { rows, cols } = dvLast; if (!rows.length) return toast("ไม่มีข้อมูล", true); const q = (v) => `"${String(v == null ? "" : v).replace(/"/g, '""')}"`;
    const txt = (c, r) => (c === "st" ? (r.online ? r.warn || "ออนไลน์" : "หลุด") : DVC[c][2](r).replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").trim());
    const csv = "﻿" + [cols.map((c) => q(DVC[c][0])).join(","), ...rows.map((r) => cols.map((c) => q(txt(c, r))).join(","))].join("\r\n");
    const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = `อุปกรณ์-${kind === "om" ? "Omada" : "Ruijie"}-${dvT[kind]}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }
});
document.addEventListener("input", (e) => { if (!e.target.matches("#omDvt .dvq,#rjDvt .dvq")) return; dvQ = e.target.value.trim(); const sec = e.target.closest("section"), kind = sec.id === "omDvt" ? "om" : "rj"; sec.querySelector(".dvtbl").innerHTML = dvBody(kind, dvAll[kind]); });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches("#omDvt tr[data-ndev],#rjDvt tr[data-rjdev]")) { e.preventDefault(); e.target.click(); } });

/* v1.25: แท็บ "ใช้เน็ตมากสุด" (แทนรายการอุปกรณ์ในแผงขวา) */
function topUseHtml(items, devAttr) {
  const act = items.filter((c) => c.rate > 0).sort((a, b) => b.rate - a.rate), tot = act.reduce((a, c) => a + c.rate, 0);
  if (!act.length) { const t = items.filter((c) => c.tot > 0).sort((a, b) => b.tot - a.tot).slice(0, 10); if (!t.length) return `<div class="dempty">${ic("check")}<span>ตอนนี้ยังไม่มีเครื่องไหนใช้เน็ต</span></div>`; const m2 = t[0].tot;
    return `<div class="tuh">ใช้ไปมากสุดตั้งแต่ต่อ <span class="fine">ความเร็วตอนนี้จะขึ้นรอบดึงข้อมูลถัดไป</span></div>` + t.map((c, i) => `<div class="tu ${c.attr ? "clk" : ""}" ${c.attr} ${c.attr ? 'tabindex="0"' : ""}><span class="tur">${i + 1}</span><span class="tun"><b>${esc(c.name)}</b><small>${esc([c.ip, c.via].filter(Boolean).join(" · "))}</small><span class="tub"><i style="width:${Math.max(3, (c.tot / m2) * 100)}%"></i></span></span><span class="tuv"><b>${fmtBytes(c.tot)}</b></span></div>`).join(""); }
  const mx = act[0].rate, by = {}; act.forEach((c) => { if (!c.via) return; const g = (by[c.via] = by[c.via] || { n: 0, r: 0 }); g.n++; g.r += c.rate; });
  const devs = Object.entries(by).sort((a, b) => b[1].r - a[1].r).slice(0, 5), dmx = devs.length ? devs[0][1].r : 1;
  const top = act.slice(0, 10).map((c, i) => `<div class="tu ${c.attr ? "clk" : ""}" ${c.attr} ${c.attr ? 'tabindex="0"' : ""}><span class="tur">${i + 1}</span><span class="tun"><b>${esc(c.name)}</b><small>${esc([c.ip, c.via].filter(Boolean).join(" · "))}</small><span class="tub"><i style="width:${Math.max(3, (c.rate / mx) * 100)}%"></i></span></span><span class="tuv"><b>${fmtRate(c.rate)}</b><small>↓${fmtRate(c.d)} ↑${fmtRate(c.u)}</small></span></div>`).join("");
  const dv = devs.map(([n, g]) => { const a = devAttr(n); return `<div class="tu ${a ? "clk" : ""}" ${a} ${a ? 'tabindex="0"' : ""}><span class="tur">${ic("lan")}</span><span class="tun"><b>${esc(n)}</b><small>${g.n} เครื่องกำลังใช้</small><span class="tub d"><i style="width:${Math.max(3, (g.r / dmx) * 100)}%"></i></span></span><span class="tuv"><b>${fmtRate(g.r)}</b><small>${Math.round((g.r / tot) * 100)}% ของทั้งหมด</small></span></div>`; }).join("");
  return `<div class="tuh">เครื่องที่ใช้เน็ตตอนนี้ <span class="fine">รวม ${fmtRate(tot)} · ${act.length} เครื่อง</span></div>${top}${dv ? `<div class="tuh">อุปกรณ์ที่ทราฟฟิกผ่านมากสุด</div>${dv}` : ""}`;
}
document.addEventListener("click", (e) => { const b = e.target.closest("[data-dvjump]"); if (!b) return; const el = document.getElementById(b.dataset.dvjump); if (el) el.scrollIntoView({ behavior: "smooth", block: "start" }); });
document.addEventListener("keydown", (e) => { if ((e.key === "Enter" || e.key === " ") && e.target.matches(".tu.clk")) { e.preventDefault(); e.target.click(); } });

/* v1.26: การ์ดเครือข่ายในหน้าภาพรวม (Omada + Ruijie) */
let ovNetF = "all";
function siteCells(evs, devs) { // 24 ช่องรายชั่วโมง: "down" = มีอุปกรณ์หลุดในชั่วโมงนั้น, "none" = ยังไม่มีข้อมูล
  const now = Date.now(), H = 3600000, cells = Array(24).fill("ok"); if (!devs.length) return cells.map(() => "none");
  devs.forEach((d) => { const e = evs.filter((x) => x.dev === d.name && (x.kind === "down" || x.kind === "up")).sort((a, b) => b.at - a.at); let on = d.online, k = 0;
    for (let i = 0; i < 24; i++) { const t1 = now - i * H, t0 = t1 - H; let off = !on; while (k < e.length && e[k].at > t0) { if (e[k].at <= t1) off = true; on = e[k].kind === "down"; k++; } if (off) cells[23 - i] = "down"; } });
  return cells;
}
function ovNetData() {
  const sites = [], alerts = [], evs = []; const now = Date.now(), D = 86400000;
  if (om && om.email) omSites().forEach((s) => { const cl = s.clients || [], e = (omHist.events || []).filter((x) => x.site === s.name && now - x.at < D);
    sites.push({ b: "Omada", key: "om:" + s.id, name: s.name, on: s.devices.filter((d) => d.online).length, all: s.devices.length, cl: cl.length, rate: cl.reduce((a, c) => a + (c.dRate || 0) + (c.uRate || 0), 0), cells: siteCells(e, s.devices) });
    netIssues(s).forEach((i) => alerts.push({ ...i, b: "Omada", site: s.name, go: i.mac ? `om|${s.id}|${i.mac}` : `om|${s.id}|` }));
    e.forEach((x) => evs.push({ ...x, b: "Omada", siteN: s.name })); });
  if (rj && rj.appid) rjSites().forEach((s) => { const hs = ((rj.snap || {}).hist || {})[String(s.id)] || [], e = ((rj.snap || {}).events || []).filter((x) => x.site === s.id && now - x.at < D);
    let cells = Array(24).fill("none"); hs.filter((p) => now - p.at < D).forEach((p) => { const i = 23 - Math.floor((now - p.at) / 3600000); if (i >= 0 && i < 24) cells[i] = p.on < p.all || cells[i] === "down" ? "down" : "ok"; });
    const sc = siteCells(e, s.devices); cells = cells.map((c, i) => (sc[i] === "down" ? "down" : c)); if (s.devices.some((d) => !d.online)) cells[23] = "down"; else if (cells[23] === "none") cells[23] = "ok";
    sites.push({ b: "Ruijie", key: "rj:" + s.id, name: s.name.trim(), on: s.devices.filter((d) => d.online).length, all: s.devices.length, cl: (s.clients || []).length, rate: (s.clients || []).reduce((a, c) => a + (c.downRate || 0) + (c.upRate || 0), 0), cells });
    rjIssues(s).forEach((i) => { const le = i.sn && e.filter((x) => x.sn === i.sn && x.kind === "down").sort((a, b) => b.at - a.at)[0], dv = i.sn && s.devices.find((d) => d.sn === i.sn);
      alerts.push({ ...i, at: i.at || (le && le.at) || (i.lv === "bad" && dv && dv.lastSeen) || 0, al: i.lv === "bad" ? "หลุดเมื่อ" : "", b: "Ruijie", site: s.name.trim(), go: i.sn ? `rj|${s.id}|${i.sn}` : `rj|${s.id}|` }); });
    e.forEach((x) => evs.push({ ...x, b: "Ruijie", siteN: s.name.trim() })); });
  const rank = { bad: 0, warn: 1, info: 2 }; alerts.sort((a, b) => rank[a.lv] - rank[b.lv] || (b.at || 0) - (a.at || 0));
  return { sites, alerts, evs };
}
function renderOvNet() {
  const el = $("#ovNet"); if (!el) return; const omOn = !!(om && om.email), rjOn = !!(rj && rj.appid);
  if (!omOn && !rjOn) { el.hidden = false; el.innerHTML = `<div class="onh"><span class="ib acc">${ic("wifi")}</span><h3>เครือข่าย</h3><span class="sp"></span></div><div class="onempty"><div><b>ยังไม่ได้เชื่อม Omada / Ruijie</b><small>เชื่อมแล้วจะเห็นอุปกรณ์หลุด สัญญาณอ่อน และการใช้เน็ตของทุกไซต์ตรงนี้</small></div><span class="sp"></span><button type="button" class="lnk" data-ovnetset>ตั้งค่าเครือข่าย ›</button></div>`; return; }
  const { sites, alerts, evs } = ovNetData(); el.hidden = false;
  if (!sites.length) { el.innerHTML = `<div class="onh"><span class="ib acc">${ic("wifi")}</span><h3>เครือข่าย</h3><span class="olive"><i></i>กำลังดึงข้อมูล…</span></div>`; return; }
  const n = (lv) => alerts.filter((a) => a.lv === lv).length, nb = n("bad"), nw = n("warn"), ni = n("info"), prob = nb + nw;
  if (ovNetF !== "all" && !n(ovNetF)) ovNetF = "all";
  const pill = (k, l, c, cls) => `<button type="button" class="opill ${cls} ${ovNetF === k ? "on" : ""}" data-ovnf="${k}" aria-pressed="${ovNetF === k}">${l}<span>${c}</span></button>`;
  const allOn = sites.reduce((a, s) => a + s.on, 0), allN = sites.reduce((a, s) => a + s.all, 0);
  const shown = alerts.filter((a) => ovNetF === "all" || a.lv === ovNetF);
  const sev = { bad: ["bad", "alert"], warn: ["warn", "alert"], info: ["acc", "help"] };
  const tm = (a) => { if (!a.at) return ""; const d = new Date(a.at), td = d.toDateString() === new Date().toDateString(); return `<span class="otm"><b>${td ? hhmm(a.at) : d.toLocaleDateString("th-TH", { day: "numeric", month: "short" }) + " " + hhmm(a.at)}</b><small>${esc(ago(d.toISOString()))}</small></span>`; };
  const left = alerts.length ? `<div class="och"><span>แจ้งเตือนตอนนี้</span><span>เรียงจากสำคัญสุด</span></div>` + shown.slice(0, 6).map((a) => `<button type="button" class="oal ${a.lv}" data-ovgo="${esc(a.go)}"><span class="nib ${sev[a.lv][0]}">${ic(sev[a.lv][1])}</span><span class="oat"><b>${esc(a.t)}</b><small><span class="obr">${a.b}</span>${esc(a.site)} · ${esc(a.h || "")}</small></span>${tm(a)}<span class="ogo">${a.go.split("|")[2] ? "ดูในผัง ›" : "เปิด ›"}</span></button>`).join("") + (shown.length > 6 ? `<button type="button" class="omore" data-gonet="1">ดูอีก ${shown.length - 6} เรื่องในหน้าเครือข่าย ›</button>` : "")
    : `<div class="ogood"><span class="ib ok">${ic("check")}</span><div><b>เครือข่ายปกติทุกไซต์</b><small>อุปกรณ์ออนไลน์ครบ ${allOn}/${allN} · ไม่มีอะไรต้องแก้ตอนนี้</small></div></div>`;
  const right = `<div class="och"><span>ไซต์ (${sites.length})</span><span>ออนไลน์ · เครื่องที่ต่อ · ใช้เน็ต</span></div>` + sites.map((s) => { const lv = s.on < s.all ? "bad" : alerts.some((a) => a.go.startsWith(s.key.replace(":", "|") + "|") && a.lv === "warn") ? "warn" : "ok";
      return `<button type="button" class="osite" data-ovgo="${esc(s.key.replace(":", "|"))}|"><span class="osn"><i class="odot ${lv}"></i><b>${esc(s.name)}</b><span class="obr">${s.b}</span></span><span class="osv">${s.rate ? fmtRate(s.rate) : "—"}</span><span class="osm"><span class="${s.on < s.all ? "bad-t" : ""}">อุปกรณ์ ${s.on}/${s.all}</span><span>${s.cl} เครื่องที่ต่อ</span></span><span class="ostr" role="img" aria-label="สถานะ 24 ชั่วโมงของ ${esc(s.name)}">${s.cells.map((c) => `<i class="${c === "down" ? "d" : c === "none" ? "n" : ""}"></i>`).join("")}</span><span class="osx"><span>24 ชม.ก่อน</span><span>ตอนนี้</span></span></button>`; }).join("");
  const dn = evs.filter((e) => e.kind === "down"), up = evs.filter((e) => e.kind === "up");
  const cur = sites.length && [...omSites().flatMap((s) => (om && om.email ? s.devices : [])), ...(rj && rj.appid ? rjSites().flatMap((s) => s.devices) : [])].filter((d) => !d.online && d.lastSeen).sort((a, b) => a.lastSeen - b.lastSeen)[0];
  const lng = cur ? { n: cur.name, s: (Date.now() - cur.lastSeen) / 1000 } : up.filter((e) => +e.note > 0).sort((a, b) => +b.note - +a.note).map((e) => ({ n: e.dev, s: +e.note }))[0];
  const dur = (s) => (s >= 3600 ? Math.round(s / 3600) + " ชม." : Math.max(1, Math.round(s / 60)) + " นาที");
  const at = Math.max((om.snap && om.snap.at) || 0, (rj.snap && rj.snap.at) || 0);
  el.innerHTML = `<div class="onh"><span class="ib ${nb ? "bad" : nw ? "warn" : "ok"}">${ic("wifi")}</span><h3>เครือข่าย</h3><span class="olive"><i class="${nb ? "bad" : ""}"></i>${sites.length} ไซต์ · ${prob ? `มีปัญหา ${prob} เรื่อง` : "ปกติ"}</span><span class="sp"></span>${alerts.length ? `<div class="opills" role="group" aria-label="กรองแจ้งเตือน">${pill("all", "ทั้งหมด", alerts.length, "")}${nb ? pill("bad", "วิกฤต", nb, "b") : ""}${nw ? pill("warn", "เตือน", nw, "w") : ""}${ni ? pill("info", "แจ้งให้ทราบ", ni, "") : ""}</div>` : ""}<button type="button" class="lnk" data-gonet="1">เปิดหน้าเครือข่าย ›</button></div>
    <div class="ogrid"><div class="ocol">${left}</div><div class="ocol">${right}</div></div>
    <div class="ofoot"><span>24 ชม. ที่ผ่านมา</span><span>หลุด <b>${dn.length}</b> ครั้ง</span><span>กลับมา <b>${up.length}</b></span>${lng ? `<span>หลุดนานสุด <b>${esc(lng.n)} ${dur(lng.s)}</b></span>` : ""}<span class="sp"></span><span>อัปเดต ${at ? hhmm(at) : "—"}${omOn ? " · Omada ทุก 30 วิ" : ""}${rjOn ? " · Ruijie ทุก 3 นาที" : ""}</span></div>`;
}
document.addEventListener("click", (e) => {
  const f = e.target.closest("[data-ovnf]"); if (f) { ovNetF = f.dataset.ovnf; return renderOvNet(); }
  if (e.target.closest("[data-ovnetset]")) { setView("set"); return; }
  const g = e.target.closest("[data-ovgo]"); if (!g) return; const [b, sid, id] = g.dataset.ovgo.split("|");
  if (netBrand !== b) { netBrand = b; lsSet("rd.netbrand", b); netAnimated = false; $("#netBody").innerHTML = ""; }
  if (b === "om") { netBrand = "om"; netSite = sid; lsSet("rd.netsite", netSite); netSel = id ? "dev:" + id : ""; netSelPort = ""; setView("net"); if (id) requestAnimationFrame(() => { netPaintPanel(); const d = $("#ndetail"); if (d && !d.hidden) d.scrollIntoView({ behavior: "smooth", block: "start" }); }); }
  else { netBrand = "rj"; rjSite = String(sid); lsSet("rd.rjsite", rjSite); rjDet = id || ""; rjPortSel = ""; setView("net"); if (id) requestAnimationFrame(() => { const d = $("#rjDet"); if (d && !d.hidden) d.scrollIntoView({ behavior: "smooth", block: "start" }); }); }
});

/* v1.27: ลิงก์ดาวน์โหลดเครื่องลูก + รหัสจับคู่ */
let pairS = {}, pairTick = 0;
function paintPair() {
  const s = pairS, on = !!s.on;
  $("#pairSt").textContent = on ? "เปิดอยู่" : "ปิด"; $("#pairSt").className = "wchip" + (on ? " ok" : "");
  $("#pairSw").textContent = on ? "ปิดลิงก์" : "เปิดลิงก์";
  $("#pairBody").hidden = !on;
  $("#pairErr").hidden = !s.err; $("#pairErr").textContent = s.err || "";
  const url = s.url ? s.url + "/" : "";
  $("#pairUrl").textContent = url || "กำลังหาที่อยู่…";
  if (url && $("#pairQr").dataset.v !== url) { const q = qrcode(0, "M"); q.addData(url); q.make(); $("#pairQr").innerHTML = q.createImgTag(4, 2); $("#pairQr").dataset.v = url; }
  const live = s.code && s.exp > Date.now();
  $("#pairCodeBox").hidden = !live; $("#pairCancel").hidden = !live;
  $("#pairNew").textContent = live ? "สร้างรหัสใหม่" : "สร้างรหัสจับคู่";
  if (live) $("#pairCode").textContent = s.code.slice(0, 3) + " " + s.code.slice(3);
  const lg = (s.log || [])[0];
  $("#pairLog").innerHTML = lg ? `ล่าสุด: ${hhmm(lg.at)} ${lg.ok ? '<span class="ok-t">จับคู่สำเร็จ</span>' : '<span class="bad-t">ไม่สำเร็จ</span>'} · ${esc(lg.host || "ไม่ทราบชื่อเครื่อง")}${lg.note ? " · " + esc(lg.note) : ""}` : "";
  clearInterval(pairTick);
  if (live) { const f = () => { const ms = s.exp - Date.now(); if (ms <= 0) { clearInterval(pairTick); return loadPair(); } $("#pairLeft").textContent = `${Math.floor(ms / 60000)}:${String(Math.floor(ms / 1000) % 60).padStart(2, "0")}`; }; f(); pairTick = setInterval(f, 1000); }
}
async function loadPair(action) {
  try { pairS = await api("/api/pair", { action: action || "status" }); paintPair(); return true; }
  catch (e) { toast(e.message, true); try { pairS = await api("/api/pair", { action: "status" }); paintPair(); } catch {} return false; }
}
$("#pairSw").addEventListener("click", async () => {
  const b = $("#pairSw"); b.disabled = true;
  if (pairS.on) await loadPair("off");
  else { b.textContent = "กำลังเปิด… (สูงสุด ~30 วิ)"; if (await loadPair("on") && pairS.enableURL) { $("#pairErr").hidden = false; $("#pairErr").className = "fine"; $("#pairErr").innerHTML = `ครั้งแรกต้องอนุมัติ Funnel ใน Tailscale ก่อน: เปิดหน้าอนุมัติในเบราว์เซอร์ให้แล้ว (หรือ <a href="#" id="pairApprove">เปิดอีกครั้ง</a>) · อนุมัติเสร็จแล้วกด "เปิดลิงก์" อีกครั้ง`; $("#pairApprove").onclick = (e) => { e.preventDefault(); api("/api/open", { what: "funnel" }).catch(() => {}); }; } }
  b.disabled = false;
});
$("#pairNew").addEventListener("click", () => loadPair("code"));
$("#pairCancel").addEventListener("click", () => loadPair("cancel"));
$("#pairCopy").addEventListener("click", () => { const u = $("#pairUrl").textContent; if (u.startsWith("https://")) navigator.clipboard.writeText(u).then(() => toast("คัดลอกลิงก์แล้ว")); });
$("#pairQrBtn").addEventListener("click", () => { const q = $("#pairQr"); q.hidden = !q.hidden; $("#pairQrBtn").setAttribute("aria-expanded", String(!q.hidden)); });
setInterval(() => { if (curView === "set" && pairS.code) loadPair(); }, 8000);

/* v1.28: เครื่องที่เพิ่งเข้าวง (24 ชม. หรือจนกว่าจะกดดู/รีโมท) */
const NEW_MS = 24 * 3600 * 1000;
let seenNew = ls("rd.seenNew", {}), notifiedNew = ls("rd.notifiedNew", {});
function isNew(p) { const c = p && p.created ? Date.parse(p.created) : 0; return !!c && Date.now() - c < NEW_MS && !seenNew[p.ip]; }
function markSeen(ip) { const p = peers.find((x) => x.ip === ip); if (!p || !isNew(p)) return; seenNew[ip] = Date.now(); for (const k in seenNew) if (Date.now() - seenNew[k] > 2 * NEW_MS) delete seenNew[k]; lsSet("rd.seenNew", seenNew); setTimeout(() => { try { drawTopo(); } catch {} }, 0); }
const newTag = (p) => (isNew(p) ? `<span class="newtag" title="เข้าวงเมื่อ ${esc(new Date(p.created).toLocaleString("th-TH"))}">ใหม่</span>` : "");
const newAgo = (p) => (isNew(p) ? `<span class="newago">เข้ามาเมื่อ ${hhmm(Date.parse(p.created))} · ${esc(ago(p.created))}</span>` : "");
function notifyNew() {
  const fresh = peers.filter((p) => isNew(p) && !notifiedNew[p.ip]);
  if (!fresh.length) return;
  fresh.forEach((p) => (notifiedNew[p.ip] = Date.now()));
  for (const k in notifiedNew) if (Date.now() - notifiedNew[k] > 2 * NEW_MS) delete notifiedNew[k];
  lsSet("rd.notifiedNew", notifiedNew);
  let box = $("#newToast"); if (!box) { box = document.createElement("div"); box.id = "newToast"; box.setAttribute("role", "status"); document.body.appendChild(box); }
  const p = fresh[0];
  box.innerHTML = `<span class="nt-dot"></span><span><b>เครื่องใหม่เข้าวง${fresh.length > 1 ? ` ${fresh.length} เครื่อง` : ""}</b> · ${esc(disp(p))} · <span class="mono">${esc(p.ip)}</span></span><button type="button" data-ntgo="${esc(p.ip)}">ดู</button><button type="button" class="nt-x" aria-label="ปิด" data-ntx>✕</button>`;
  box.className = "show"; clearTimeout(box._t); box._t = setTimeout(() => (box.className = ""), 15000);
}
document.addEventListener("click", (e) => {
  const g = e.target.closest("[data-ntgo]"); if (g) { $("#newToast").className = ""; if (fresh1()) { stF = "new"; } setView("fleet"); return; }
  if (e.target.closest("[data-ntx]")) $("#newToast").className = "";
});
function fresh1() { return peers.some(isNew); }

// ---------- รันสคริปต์บนเครื่องลูก ----------
let scData = { lib: [], jobs: [] }, scCur = 0, scEngCur = "ps", scSel = new Set(), scOpenJob = "", scTimer = 0, scArm = false, scStep = 1, scTab = "compose";
let scTgGrp = "", scTgSt = "all", scJobF = "all", scSrcOpen = "", scOutOpen = "";
const SC_ROW_CAP = 400;
const SC_DANGER = /\bformat\b|Remove-Item[^\n]*(-Recurse|C:\\)|\brm\s+-rf|del\s+\/[sq]|\brd\s+\/s|\bshutdown\b|\bdiskpart\b|cipher\s+\/w|Format-Volume|Clear-Disk/i;
function scDanger(t) { const m = (t || "").match(SC_DANGER); return m ? m[0] : ""; }
const scWin = () => peers.filter((p) => p.os === "windows");
async function scLoad() { try { scData = await api("/api/scripts"); } catch (e) { scErr(e.message); } scPaint(); }
function scErr(m, which) { const e = $(which === 1 ? "#scErr1" : "#scErr"); e.hidden = !m; e.textContent = m || ""; if (which !== 1) { const e1 = $("#scErr1"); e1.hidden = true; } }
function scPaintRun() { const n = scSel.size; scArm = false; const b = $("#scRun"); b.classList.remove("confirm"); b.textContent = n ? t("sc_run", n) : t("sc_run0"); b.disabled = !n; $("#scTgN").textContent = t("sc_sel_n", n, scWin().length); }
function scGroupChips() {
  const win = scWin(), used = {};
  win.forEach((p) => { const g = grpOf(p); used[g] = (used[g] || 0) + 1; });
  const ks = Object.keys(used).sort((a, b) => used[b] - used[a]);
  const chip = (gid, nm, n) => `<button type="button" class="sc-gchip ${scTgGrp === gid ? "on" : ""}" data-scgrp="${esc(gid)}">${esc(nm)} <b>${n}</b></button>`;
  const grp = ks.length > 1 ? chip("", t("sc_f_all"), win.length) + ks.map((gid) => { const g = groups.find((x) => x.id === gid); return chip(gid, g ? g.name : (lang === "th" ? "ไม่จัดกลุ่ม" : "No group"), used[gid]); }).join("") : "";
  const st = ["all", "online", "offline"].map((k) => `<button type="button" class="${scTgSt === k ? "on" : ""}" data-scst="${k}">${t(k === "all" ? "sc_f_all" : k === "online" ? "sc_f_on" : "sc_f_off")}</button>`).join("");
  return `<div class="sc-filters">${grp ? `<div class="sc-grps">${grp}</div>` : ""}<span class="seg2 sm sc-stseg">${st}</span></div>`;
}
function verGE(v, min) { const a = String(v || "").split("."), b = min.split("."); for (let i = 0; i < 3; i++) { const x = +a[i] || 0, y = +b[i] || 0; if (x !== y) return x > y; } return true; }
function scReady(p) { const d = inv[p.ip]; if (!d) return { ok: 0, lab: t("sc_cli_none"), err: "" }; const err = String(d.updErr || ""); if (!d.ver) return { ok: 0, lab: t("sc_cli_old"), err }; return { ok: verGE(d.ver, "1.30.0") ? 1 : 0, lab: d.ver, err }; }
function scTgList() {
  const q = $("#scTgQ").value.trim().toLowerCase();
  return scWin().filter((p) => (scTgGrp === "" || grpOf(p) === scTgGrp) && (scTgSt === "all" || (scTgSt === "online") === !!p.online)
      && (!q || [disp(p), p.name, p.ip, (groups.find((g) => g.id === grpOf(p)) || {}).name || ""].some((v) => String(v).toLowerCase().includes(q))))
    .sort((a, b) => (b.online - a.online) || disp(a).localeCompare(disp(b)) || ipCmp(a, b));
}
function scPaintTg() {
  $("#scGrps").innerHTML = scGroupChips();
  const l = scTgList(), shown = l.slice(0, SC_ROW_CAP);
  const allOn = shown.length > 0 && shown.every((p) => scSel.has(p.ip));
  const gname = (p) => { const g = groups.find((x) => x.id === grpOf(p)); return g ? g.name : "—"; };
  const pu = (p) => { const d = inv[p.ip]; return d && arr(d.pupd).length ? arr(d.pupd).length : 0; };
  $("#scTg").innerHTML = l.length ? `<table class="sc-tbl"><thead><tr>
      <th class="ck"><input type="checkbox" id="scCkAll" ${allOn ? "checked" : ""} aria-label="${t("sc_all")}"></th>
      <th>${t("sc_c_pc")}</th><th>${t("sc_c_grp")}</th><th>${t("sc_c_ip")}</th><th>${t("sc_c_st")}</th><th>${t("sc_c_win")}</th><th class="num">${t("ovc").pupd}</th><th>${t("sc_c_cli")}</th></tr></thead><tbody>
    ${shown.map((p) => { const d = inv[p.ip] || {}, n = pu(p); return `<tr class="${scSel.has(p.ip) ? "sel" : ""}" data-scrow="${esc(p.ip)}">
      <td class="ck"><input type="checkbox" data-scip="${esc(p.ip)}" ${scSel.has(p.ip) ? "checked" : ""} aria-label="${esc(disp(p))}"></td>
      <td class="nm"><b>${esc(disp(p))}</b>${d.host && d.host !== disp(p) ? `<small class="mono">${esc(d.host)}</small>` : ""}</td>
      <td class="fine">${esc(gname(p))}</td>
      <td class="mono fine">${esc(p.ip)}</td>
      <td><span class="st-dot ${p.online ? "on" : ""}"></span>${p.online ? t("sc_f_on") : t("sc_f_off")}</td>
      <td class="fine">${esc(winShort(d) || "—")}</td>
      <td class="num">${n ? `<span class="sc-pu">${n}</span>` : "<span class=\"fine\">—</span>"}</td><td>${((r) => r.err ? `<span class="sc-nocli" title="${esc(t("sc_upderr", r.err))}">${esc(r.lab)} ⚠</span>` : r.ok ? `<span class="mono fine">${esc(r.lab)}</span>` : `<span class="sc-nocli" title="${esc(t("sc_warn_cli", 1))}">${esc(r.lab)}</span>`)(scReady(p))}</td></tr>`; }).join("")}
    </tbody></table>${l.length > SC_ROW_CAP ? `<p class="fine sc-cap">${t("sc_cap", SC_ROW_CAP)}</p>` : ""}` : `<p class="fine">${t("sc_nowin")}</p>`;
  const bad = [...scSel].map((ip) => peers.find((x) => x.ip === ip)).filter((p) => p && !scReady(p).ok).length;
  $("#scTgWarn").hidden = !bad; $("#scTgWarn").textContent = bad ? t("sc_warn_cli", bad) : "";
  scPaintRun();
}
function scShowStep(n) { scStep = n; $("#scStep1").hidden = n !== 1; $("#scStep2").hidden = n !== 2; $("#scS1").classList.toggle("on", n === 1); $("#scS1").classList.toggle("done", n === 2); $("#scS2").classList.toggle("on", n === 2); if (n === 2) scPaintTg(); }
function scShowTab(tab) { scTab = tab; $("#scPre").hidden = tab !== "preset"; $("#scCompose").hidden = tab !== "compose"; $("#scHist").hidden = tab !== "hist"; $$("#scDlg [data-sctab]").forEach((b) => b.classList.toggle("on", b.dataset.sctab === tab)); }
function scPaintEng() { $$("#scEng [data-eng]").forEach((b) => b.classList.toggle("on", b.dataset.eng === scEngCur)); $("#scText").placeholder = scEngCur === "cmd" ? "@echo off" : ""; }
function scPaint() {
  scPaintEng(); scPaintPresets();
  $("#scNext").textContent = t("sc_next");
  $("#scLibList").innerHTML = scData.lib.length ? scData.lib.map((s) => `<button type="button" class="sc-li ${scCur === s.id ? "on" : ""}" data-scid="${s.id}">${ic("term")}<span>${esc(s.name)}</span><em class="sc-eng">${s.eng === "cmd" ? "BAT" : "PS"}</em></button>`).join("") : `<p class="fine">${t("sc_empty_lib")}</p>`;
  $("#scDel").hidden = !scCur;
  const name = (ip) => { const p = peers.find((x) => x.ip === ip); return p ? disp(p) : ip; };
  const STO = ["ok", "fail", "wait", "run", "exp"];
  $("#scWaitH").textContent = t("sc_wait_h");
  $("#scJobs").innerHTML = scData.jobs.length ? scData.jobs.slice(0, 50).map((j) => {
    const ts = Object.entries(j.targets || {}), tot = ts.length || 1;
    const c = (k) => ts.filter(([, r]) => (k === "wait" ? r.st === "wait" || r.st === "run" : r.st === k)).length;
    const ok = c("ok"), bad = c("fail"), wait = ts.filter(([, r]) => r.st === "wait").length, running = ts.filter(([, r]) => r.st === "run").length, pend = wait + running, exp = c("exp"), open = scOpenJob === j.id;
    const pct = (n) => (n / tot) * 100;
    const pill = (cls, lab, n) => n ? `<em class="${cls}">${lab} <b>${n}</b></em>` : "";
    const fl = open ? scJobF : "all";
    const rows = ts.filter(([, r]) => fl === "all" || (fl === "wait" ? r.st === "wait" || r.st === "run" : r.st === fl))
      .sort((a, b) => STO.indexOf(a[1].st) - STO.indexOf(b[1].st) || name(a[0]).localeCompare(name(b[0])));
    const fchip = (k, lab, n) => `<button type="button" class="chip ${fl === k ? "on" : ""}" data-scjf="${k}" ${n || k === "all" ? "" : "disabled"}>${lab}${k === "all" ? ` <b>${ts.length}</b>` : n ? ` <b>${n}</b>` : ""}</button>`;
    return `<article class="sc-job ${open ? "open" : ""}">
      <button type="button" class="sc-jh" data-scjob="${esc(j.id)}" aria-expanded="${open}">
        <time class="mono">${fmtWhen(j.created)}</time><em class="sc-eng">${j.eng === "cmd" ? "BAT" : "PS"}</em>
        <b>${esc(j.name || j.script.split("\n")[0].slice(0, 60))}</b>
        <span class="sc-bar" role="img" aria-label="${esc(t("sc_prog", ok, bad, pend))}"><i class="ok" style="width:${pct(ok)}%"></i><i class="bad" style="width:${pct(bad)}%"></i><i class="wait" style="width:${pct(pend)}%"></i><i class="exp" style="width:${pct(exp)}%"></i></span>
        <span class="sc-cnt">${pill("ok", t("sc_st").ok, ok)}${pill("bad", t("sc_st").fail, bad)}${pill("wait", t("sc_st").run, running)}${pill("wait", t("sc_st").wait, wait)}${pill("", t("sc_st").exp, exp)}</span>${ic("chev")}</button>
      ${open ? `<div class="sc-jb">
        <div class="sc-jmeta"><span class="fine">${esc(t("sc_by", j.by || "—"))}</span><span style="flex:1"></span>
          <button class="ghost sm" type="button" data-scsrc="${esc(j.id)}">${t(scSrcOpen === j.id ? "sc_src_hide" : "sc_src_show")}</button>
          ${pend ? `<button class="ghost sm" type="button" data-scretry="${esc(j.id)}">${t("sc_retry")}</button><button class="ghost sm" type="button" data-sccancel="${esc(j.id)}">${t("sc_cancel")}</button>` : ""}
          ${bad + exp ? `<button class="ghost sm" type="button" data-scfail="${esc(j.id)}">${t("sc_rerun_fail")}</button>` : ""}
          <button class="ghost sm" type="button" data-screuse="${esc(j.id)}">${t("sc_reuse")}</button></div>
        ${scSrcOpen === j.id ? `<pre class="sc-src mono">${esc(j.script)}</pre>` : ""}
        <p class="fine sc-okh">${t("sc_ok_h")}</p><div class="sc-jfil">${fchip("all", t("sc_f_all"))}${fchip("ok", t("sc_st").ok, ok)}${fchip("fail", t("sc_st").fail, bad)}${fchip("wait", t("sc_st").wait, pend)}${fchip("exp", t("sc_st").exp, exp)}</div>
        ${rows.length ? `<div class="sc-scroll"><table class="sc-tbl res"><thead><tr><th>${t("sc_c_pc")}</th><th>${t("sc_c_ip")}</th><th>${t("sc_c_st")}</th><th class="num">${t("sc_c_code")}</th><th>${t("sc_c_out")}</th><th>${t("sc_c_when")}</th><th></th></tr></thead><tbody>
          ${rows.map(([ip, r]) => { const key = j.id + "|" + ip, has = r.st === "ok" || r.st === "fail" || r.out; return `<tr class="st-${r.st}"><td class="nm"><span class="st-dot"></span><b>${esc(name(ip))}</b></td><td class="mono fine">${esc(ip)}</td>
            <td><span class="sc-badge">${t("sc_st")[r.st] || r.st}</span>${r.note ? `<small class="sc-note" title="${esc(r.note)}">${esc(r.note)}</small>` : ""}</td><td class="num mono">${r.st === "ok" || r.st === "fail" ? (r.code || 0) : "—"}</td>${((o) => `<td class="fine sc-prev ${o.bad ? "bad-t" : ""}" title="${esc((r.out || "").slice(0, 400))}">${esc(o.line.slice(0, 70) || "—")}</td>`)(outPreview(r.out))}<td class="fine">${r.at ? fmtWhen(r.at) : "—"}</td>
            <td class="num">${has ? `<button type="button" class="link sm" data-scout="${esc(key)}" aria-expanded="${scOutOpen === key}">${t("sc_view")}</button>` : ""}</td></tr>
            ${has && scOutOpen === key ? `<tr class="sc-outrow"><td colspan="7"><div class="sc-out"><button type="button" class="sc-cp" data-sccp="${esc(key)}" title="${t("sc_copy")}">${ic("copy")}</button><pre class="mono">${esc(r.out || t("sc_noout"))}</pre>${r.trunc ? `<span class="fine sc-tr">${t("sc_trunc")}</span>` : ""}</div></td></tr>` : ""}`; }).join("")}
        </tbody></table></div>` : `<p class="fine">${t("sc_nofilter")}</p>`}</div>` : ""}</article>`;
  }).join("") : `<p class="fine">${t("sc_empty_jobs")}</p>`;
  scPaintTg();
}
const WU_INSTALL = `$s = New-Object -ComObject Microsoft.Update.Session
$r = $s.CreateUpdateSearcher().Search("IsInstalled=0 AND IsHidden=0 AND Type='Software'")
if ($r.Updates.Count -eq 0) { 'ไม่มีอัปเดตค้าง'; return }
$col = New-Object -ComObject Microsoft.Update.UpdateColl
foreach ($u in $r.Updates) { try { $u.AcceptEula() } catch {}; [void]$col.Add($u) }
$d = $s.CreateUpdateDownloader(); $d.Updates = $col; [void]$d.Download()
$i = $s.CreateUpdateInstaller(); $i.Updates = $col; $res = $i.Install()
"ติดตั้ง $($col.Count) รายการ · ผลลัพธ์=$($res.ResultCode) (2=สำเร็จ) · ต้องรีบูต=$($res.RebootRequired)"`;
const WG_FLAGS = "--silent --accept-source-agreements --accept-package-agreements";
const wgInstall = (id) => `winget install --id ${id} -e ${WG_FLAGS} --scope machine\nif ($LASTEXITCODE -ne 0) { winget install --id ${id} -e ${WG_FLAGS} }\n"exit=$LASTEXITCODE"`;
const RD_UPDATE_PS = "$ErrorActionPreference = 'Stop'\n[Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12\n$base = 'https://raw.githubusercontent.com/bagwrcphoto-boop/remotedesk/main/release/'\n$dir = 'C:\\Program Files\\RemoteDesk'\n$exe = Join-Path $dir 'RemoteDesk.exe'\nif (!(Test-Path $exe)) { throw 'ไม่พบไคลเอนต์ RemoteDesk บนเครื่องนี้ — ต้องลงตัวติดตั้งก่อน' }\n$r = [guid]::NewGuid().ToString('N')\n$v = Invoke-RestMethod ($base + 'version.json?r=' + $r)\n$tmp = Join-Path $dir ('RemoteDesk.new.' + $r)\nInvoke-WebRequest ($base + 'RemoteDesk.exe?v=' + $v.version + '&r=' + $r) -OutFile $tmp -UseBasicParsing\n$h = (Get-FileHash $tmp -Algorithm SHA256).Hash.ToLower()\nif ($h -ne $v.sha256.ToLower() -or (Get-Item $tmp).Length -ne $v.size) {\n  Remove-Item $tmp -Force -ErrorAction SilentlyContinue\n  throw 'ไฟล์ที่ดาวน์โหลดไม่ตรงกับที่ประกาศไว้ (ขนาด/SHA-256)'\n}\n$old = Join-Path $dir ('RemoteDesk.old.' + $r)\nMove-Item $exe $old -Force\nMove-Item $tmp $exe -Force\nGet-ChildItem $dir -Filter 'RemoteDesk.old.*' -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue\nRemove-Item \"$env:ProgramData\\RemoteDesk\\update-check\",\"$env:ProgramData\\RemoteDesk\\update-error\" -Force -ErrorAction SilentlyContinue\nforeach ($t in @('RemoteDesk Agent Service','RemoteDesk Agent')) {\n  schtasks /end /tn $t 2>$null | Out-Null\n  schtasks /run /tn $t 2>$null | Out-Null\n}\n'อัปเดตเป็น ' + $v.version + ' แล้ว'\n";
const SC_PRESETS = [
  { cat: "upd", ic: "download", id: "winupd", name: () => t("pu_job"), desc: () => (lang === "th" ? "ดาวน์โหลดและติดตั้งอัปเดต Windows ที่ค้างทั้งหมด" : "Download and install all pending Windows updates"), eng: "ps", script: () => WU_INSTALL },
  { cat: "upd", ic: "download", id: "rdupd", name: () => (lang === "th" ? "อัปเดต RemoteDesk บนเครื่องลูก" : "Update RemoteDesk client"), desc: () => (lang === "th" ? "โหลดเวอร์ชันล่าสุดมาสลับให้เลย (ตรวจ SHA-256)" : "Download and swap in the newest build (SHA-256 checked)"), eng: "ps", script: () => RD_UPDATE_PS },
  { cat: "upd", ic: "refresh", id: "wgup", name: () => (lang === "th" ? "อัปเดตโปรแกรมทั้งหมด" : "Update all software"), desc: () => (lang === "th" ? "winget upgrade --all (Chrome, Zoom, ฯลฯ)" : "winget upgrade --all"), eng: "ps", script: () => `winget upgrade --all ${WG_FLAGS}\n"exit=$LASTEXITCODE"` },
  { cat: "app", ic: "download", id: "chrome", name: () => "Google Chrome", desc: () => "winget · Google.Chrome", eng: "ps", script: () => wgInstall("Google.Chrome") },
  { cat: "app", ic: "download", id: "7zip", name: () => "7-Zip", desc: () => "winget · 7zip.7zip", eng: "ps", script: () => wgInstall("7zip.7zip") },
  { cat: "app", ic: "download", id: "reader", name: () => "Acrobat Reader", desc: () => "winget · Adobe.Acrobat.Reader.64-bit", eng: "ps", script: () => wgInstall("Adobe.Acrobat.Reader.64-bit") },
  { cat: "app", ic: "download", id: "vlc", name: () => "VLC", desc: () => "winget · VideoLAN.VLC", eng: "ps", script: () => wgInstall("VideoLAN.VLC") },
  { cat: "app", ic: "edit", id: "wgcustom", edit: 1, name: () => (lang === "th" ? "ลงโปรแกรมอื่น…" : "Install other app…"), desc: () => t("sc_custom_edit"), eng: "ps", script: () => wgInstall("ผู้ผลิต.ชื่อโปรแกรม") },
  { cat: "sys", ic: "power", id: "restart", danger: 1, name: () => (lang === "th" ? "รีสตาร์ทเครื่อง" : "Restart PC"), desc: () => (lang === "th" ? "เตือนผู้ใช้ แล้วรีสตาร์ทใน 2 นาที" : "Warn the user, restart in 2 min"), eng: "cmd", script: () => `shutdown /r /t 120 /c "RemoteDesk: เครื่องจะรีสตาร์ทใน 2 นาที กรุณาบันทึกงาน"` },
  { cat: "sys", ic: "power", id: "shutdown", danger: 1, name: () => (lang === "th" ? "ปิดเครื่อง" : "Shut down PC"), desc: () => (lang === "th" ? "เตือนผู้ใช้ แล้วปิดใน 2 นาที" : "Warn the user, shut down in 2 min"), eng: "cmd", script: () => `shutdown /s /t 120 /c "RemoteDesk: เครื่องจะปิดใน 2 นาที กรุณาบันทึกงาน"` },
  { cat: "sys", ic: "wifi", id: "dns", name: () => (lang === "th" ? "ล้าง DNS / ต่อเน็ตใหม่" : "Flush DNS / renew IP"), desc: () => "ipconfig /flushdns + /renew", eng: "cmd", script: () => `ipconfig /flushdns\nipconfig /renew\nping -n 1 1.1.1.1` },
  { cat: "sys", ic: "printer", id: "spool", name: () => (lang === "th" ? "แก้ปริ้นเตอร์ค้าง" : "Fix stuck printer"), desc: () => (lang === "th" ? "ล้างคิวพิมพ์ + เริ่มบริการใหม่" : "Clear queue + restart spooler"), eng: "ps", script: () => `Stop-Service Spooler -Force\nStart-Sleep 2\nGet-ChildItem "$env:SystemRoot\\System32\\spool\\PRINTERS" -File -ErrorAction SilentlyContinue | Remove-Item -Force -ErrorAction SilentlyContinue\nStart-Service Spooler\n'ล้างคิวพิมพ์และเริ่มบริการใหม่แล้ว'` },
  { cat: "sys", ic: "drive", id: "temp", name: () => (lang === "th" ? "ล้างไฟล์ชั่วคราว" : "Clear temp files"), desc: () => (lang === "th" ? "ลบไฟล์ temp ที่เก่ากว่า 2 วัน" : "Delete temp files older than 2 days"), eng: "ps", script: () => `$b=(Get-PSDrive C).Free; $old=(Get-Date).AddDays(-2)\n$p=@("$env:SystemRoot\\Temp") + (Get-ChildItem C:\\Users -Directory -ErrorAction SilentlyContinue | ForEach-Object { Join-Path $_.FullName 'AppData\\Local\\Temp' })\nforeach($d in $p){ Get-ChildItem $d -Recurse -Force -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -lt $old } | Remove-Item -Force -ErrorAction SilentlyContinue }\n"คืนพื้นที่ $([math]::Round(((Get-PSDrive C).Free-$b)/1MB)) MB"` },
  { cat: "sys", ic: "shield", id: "gp", name: () => (lang === "th" ? "อัปเดต Group Policy" : "Update Group Policy"), desc: () => "gpupdate /force", eng: "cmd", script: () => `gpupdate /force` },
  { cat: "chk", ic: "shield", id: "actchk", name: () => (lang === "th" ? "ตรวจสถานะ Activate" : "Check activation"), desc: () => "slmgr /dli + Office", eng: "cmd", script: () => `cscript //nologo %windir%\\system32\\slmgr.vbs /dli` },
  { cat: "chk", ic: "pulse", id: "dsk", name: () => (lang === "th" ? "ตรวจสุขภาพดิสก์" : "Check disk health"), desc: () => "Get-PhysicalDisk", eng: "ps", script: () => `Get-PhysicalDisk | Select-Object FriendlyName,MediaType,HealthStatus,@{n='GB';e={[math]::Round($_.Size/1GB)}} | Format-Table -Auto | Out-String` },
  { cat: "chk", ic: "lan", id: "ipall", name: () => (lang === "th" ? "ดูข้อมูลเครือข่าย" : "Network info"), desc: () => "ipconfig /all", eng: "cmd", script: () => `ipconfig /all` },
];
// บรรทัดสรุปผล: ถ้ามีบรรทัดที่ส่อว่าพลาด ให้โชว์บรรทัดนั้นก่อน
const ERR_RE = /error|fail|denied|not recognized|cannot|unable|exception|ผิดพลาด|ไม่สำเร็จ|ไม่พบ|ไม่ได้/i;
function outPreview(out) {
  const ls = String(out || "").split("\n").map((x) => x.trim()).filter(Boolean);
  const bad = ls.find((x) => ERR_RE.test(x));
  return { line: bad || ls[ls.length - 1] || "", bad: !!bad };
}
function scPaintPresets() {
  const cats = [["upd", "sc_cat_upd"], ["app", "sc_cat_app"], ["sys", "sc_cat_sys"], ["chk", "sc_cat_chk"]];
  $("#scPresets").innerHTML = cats.map(([c, lab]) => `<section class="sc-pcat"><h4>${t(lab)}</h4><div class="sc-pgrid">${SC_PRESETS.filter((x) => x.cat === c).map((x) => `<button type="button" class="sc-pcard ${x.danger ? "danger" : ""}" data-scp="${x.id}">${ic(x.ic)}<span><b>${esc(x.name())}</b><small>${esc(x.desc())}</small></span></button>`).join("")}</div></section>`).join("");
}
// เปิดหน้ารันสคริปต์พร้อมเติมสคริปต์+เลือกเครื่องให้ (ใช้โดยปุ่มติดตั้งอัปเดต/ลงโปรแกรม)
function scOpenScript(name, eng, script, ips) {
  scOpen(ips && ips.length ? ips : null);
  scCur = 0; scEngCur = eng || "ps"; $("#scName").value = name || ""; $("#scText").value = script || "";
  scShowTab("compose"); scShowStep(ips && ips.length ? 2 : 1); scPaint();
}
function scOpen(pre) {
  $("#toolMenu").hidden = true; scErr("");
  if (pre && pre.length) { scSel = new Set(pre.filter((ip) => scWin().some((p) => p.ip === ip))); }
  scShowTab(pre && pre.length ? "compose" : "preset"); scShowStep(pre && pre.length ? 2 : 1);
  $("#scDlg").showModal(); scLoad();
  clearInterval(scTimer); scTimer = setInterval(() => { if (!$("#scDlg").open) return clearInterval(scTimer); if (scData.jobs.some((j) => Object.values(j.targets || {}).some((r) => r.st === "wait" || r.st === "run"))) scLoad(); }, 5000);
}
$("#mScripts").addEventListener("click", () => scOpen());
$("#bulkScript").addEventListener("click", () => { const ips = [...picked]; scOpen(ips); });
$("#scTgQ").addEventListener("input", scPaintTg);
$("#scTg").addEventListener("change", (e) => { const c = e.target.closest("[data-scip]"); if (!c) return; c.checked ? scSel.add(c.dataset.scip) : scSel.delete(c.dataset.scip); scPaintRun(); });
$("#scGrps").addEventListener("click", (e) => {
  const g = e.target.closest("[data-scgrp]"); if (g) { scTgGrp = g.dataset.scgrp; return scPaintTg(); }
  const st = e.target.closest("[data-scst]"); if (st) { scTgSt = st.dataset.scst; return scPaintTg(); }
});
$("#scTg").addEventListener("click", (e) => {
  if (e.target.closest("#scCkAll")) { const l = scTgList().slice(0, SC_ROW_CAP); const all = l.every((p) => scSel.has(p.ip)); l.forEach((p) => (all ? scSel.delete(p.ip) : scSel.add(p.ip))); return scPaintTg(); }
  if (e.target.matches("[data-scip]")) return;
  const r = e.target.closest("[data-scrow]"); if (r) { const ip = r.dataset.scrow; scSel.has(ip) ? scSel.delete(ip) : scSel.add(ip); scPaintTg(); }
});
$("#scTgAll").addEventListener("click", () => { const l = scTgList().slice(0, SC_ROW_CAP); const all = l.length && l.every((p) => scSel.has(p.ip)); l.forEach((p) => (all ? scSel.delete(p.ip) : scSel.add(p.ip))); scPaintTg(); });
$("#scNew").addEventListener("click", () => { scCur = 0; scEngCur = "ps"; $("#scName").value = ""; $("#scText").value = ""; scErr(""); scPaint(); $("#scName").focus(); });
$("#scEng").addEventListener("click", (e) => { const b = e.target.closest("[data-eng]"); if (b) { scEngCur = b.dataset.eng; scPaintEng(); } });
$("#scPresets").addEventListener("click", (e) => {
  const b = e.target.closest("[data-scp]"); if (!b) return;
  const x = SC_PRESETS.find((y) => y.id === b.dataset.scp); if (!x) return;
  scCur = 0; scEngCur = x.eng; $("#scName").value = x.name(); $("#scText").value = x.script(); scErr(""); scErr("", 1);
  scShowTab("compose"); scShowStep(x.edit ? 1 : 2); scPaint(); if (x.edit) $("#scText").focus();
});
$("#scNext").addEventListener("click", () => { const script = $("#scText").value.trim(); if (!script) { scErr(t("sc_need"), 1); return $("#scText").focus(); } scErr("", 1); scShowStep(2); });
$("#scBack").addEventListener("click", () => { scErr(""); scShowStep(1); $("#scText").focus(); });
$$("#scDlg [data-sctab]").forEach((b) => b.addEventListener("click", () => scShowTab(b.dataset.sctab)));
$("#scLibList").addEventListener("click", (e) => { const b = e.target.closest("[data-scid]"); if (!b) return; const s = scData.lib.find((x) => x.id === +b.dataset.scid); if (!s) return; scCur = s.id; scEngCur = s.eng === "cmd" ? "cmd" : "ps"; $("#scName").value = s.name; $("#scText").value = s.script; scErr(""); scPaint(); });
$("#scSave").addEventListener("click", async () => {
  const name = $("#scName").value.trim(), script = $("#scText").value.trim();
  if (!name) { scErr(t("sc_need_name"), 1); return $("#scName").focus(); } if (!script) { scErr(t("sc_need"), 1); return $("#scText").focus(); }
  try { scData = await api("/api/scripts", { save: { id: scCur, name, eng: scEngCur, script } }); const s = scData.lib.find((x) => x.name === name && x.script === script); if (s) scCur = s.id; scErr("", 1); toast(t("sc_saved")); scPaint(); } catch (e) { scErr(e.message, 1); }
});
$("#scDel").addEventListener("click", async () => { if (!scCur) return; try { scData = await api("/api/scripts", { del: scCur }); scCur = 0; $("#scName").value = ""; $("#scText").value = ""; scPaint(); } catch (e) { scErr(e.message); } });
$("#scRun").addEventListener("click", async () => {
  const script = $("#scText").value.trim(); if (!script) { scErr(t("sc_need")); return $("#scText").focus(); } if (!scSel.size) return;
  const b = $("#scRun");
  if (!scArm) { scArm = true; const dg = scDanger(script); b.textContent = t("sc_confirm", scSel.size); b.classList.add("confirm"); scErr(dg ? t("sc_danger", dg) : ""); return; }
  scArm = false; b.classList.remove("confirm"); b.disabled = true;
  try { scData = await api("/api/scripts", { run: { name: $("#scName").value.trim(), eng: scEngCur, script, targets: [...scSel] } }); scOpenJob = (scData.jobs[0] || {}).id || ""; scErr(""); toast(t("sc_sent", scSel.size)); scShowTab("hist"); scPaint(); } catch (e) { scErr(e.message); scPaintRun(); }
});
$("#scJobs").addEventListener("click", async (e) => {
  const h = e.target.closest("[data-scjob]"); if (h) { const id = h.dataset.scjob; scOpenJob = scOpenJob === id ? "" : id; scJobF = "all"; scOutOpen = ""; return scPaint(); }
  const sf = e.target.closest("[data-scjf]"); if (sf) { scJobF = sf.dataset.scjf; scOutOpen = ""; return scPaint(); }
  const ss2 = e.target.closest("[data-scsrc]"); if (ss2) { scSrcOpen = scSrcOpen === ss2.dataset.scsrc ? "" : ss2.dataset.scsrc; return scPaint(); }
  const so = e.target.closest("[data-scout]"); if (so) { scOutOpen = scOutOpen === so.dataset.scout ? "" : so.dataset.scout; return scPaint(); }
  const rt = e.target.closest("[data-scretry]"); if (rt) { toast(t("sc_retrying")); try { scData = await api("/api/scripts", { retry: rt.dataset.scretry }); scPaint(); setTimeout(scLoad, 2500); } catch (er) { scErr(er.message); } return; }
  const c = e.target.closest("[data-sccancel]"); if (c) { try { scData = await api("/api/scripts", { cancel: c.dataset.sccancel }); scPaint(); } catch (er) { scErr(er.message); } return; }
  const cp = e.target.closest("[data-sccp]"); if (cp) { const [jid, ip] = cp.dataset.sccp.split("|"); const j = scData.jobs.find((x) => x.id === jid); const out = j && j.targets[ip] ? j.targets[ip].out || "" : ""; navigator.clipboard.writeText(out).then(() => toast(t("sc_copied"))).catch(() => {}); return; }
  const rf = e.target.closest("[data-scfail]"); if (rf) { const j = scData.jobs.find((x) => x.id === rf.dataset.scfail); if (j) { const fails = Object.entries(j.targets || {}).filter(([, v]) => v.st === "fail" || v.st === "exp").map(([ip]) => ip).filter((ip) => scWin().some((p) => p.ip === ip)); if (!fails.length) return toast(t("sc_nofail")); scCur = 0; scEngCur = j.eng === "cmd" ? "cmd" : "ps"; $("#scName").value = j.name || ""; $("#scText").value = j.script; scSel = new Set(fails); scShowTab("compose"); scShowStep(2); scPaint(); } return; }
  const r = e.target.closest("[data-screuse]"); if (r) { const j = scData.jobs.find((x) => x.id === r.dataset.screuse); if (j) { scCur = 0; scEngCur = j.eng === "cmd" ? "cmd" : "ps"; $("#scName").value = j.name || ""; $("#scText").value = j.script; scSel = new Set(Object.keys(j.targets || {})); scShowTab("compose"); scShowStep(1); scPaint(); $("#scText").focus(); } }
});

// ---------- ค้นหาโปรแกรมทั้งฟลีต ----------
let afOpen = "";
function afIndex() {
  const m = new Map();
  peers.forEach((p) => { const d = inv[p.ip]; if (!d) return; appRows(d).forEach((a) => {
    const k = String(a.n || "").trim(); if (!k) return;
    if (!m.has(k)) m.set(k, []);
    m.get(k).push({ p, v: a.v || "" });
  }); });
  return m;
}
function afRender() {
  const q = $("#afQ").value.trim().toLowerCase(), m = afIndex();
  const all = [...m.entries()].sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]));
  $("#afN").textContent = t("af_n", all.length, peers.filter((p) => inv[p.ip]).length);
  if (!q) { $("#afList").innerHTML = `<p class="fine">${t("af_type")}</p>`; return; }
  const hit = all.filter(([n]) => n.toLowerCase().includes(q)).slice(0, 60);
  $("#afList").innerHTML = hit.length ? hit.map(([n, l]) => {
    const vers = [...new Set(l.map((x) => x.v).filter(Boolean))];
    return `<div class="af-row ${afOpen === n ? "open" : ""}"><button type="button" class="af-h" data-af="${esc(n)}" aria-expanded="${afOpen === n}"><b>${esc(n)}</b>${vers.length ? `<span class="fine">${esc(vers.slice(0, 3).join(", "))}${vers.length > 3 ? "…" : ""}</span>` : ""}<span style="flex:1"></span><span class="af-c">${t("af_pcs", l.length)}</span>${ic("chev")}</button>
      ${afOpen === n ? `<div class="af-pcs">${l.sort((a, b) => disp(a.p).localeCompare(disp(b.p))).map((x) => `<button type="button" class="af-pc" data-afpc="${esc(x.p.ip)}"><i class="dot ${x.p.online ? "on" : ""}"></i><span class="af-pn"><b>${esc(disp(x.p))}</b><small class="mono">${esc(x.p.ip)}${x.v ? ` · ${esc(x.v)}` : ""}</small></span></button>`).join("")}</div>` : ""}</div>`;
  }).join("") : `<p class="fine">${t("af_none")}</p>`;
}
$("#mAppFind").addEventListener("click", () => { $("#toolMenu").hidden = true; afOpen = ""; $("#afQ").value = ""; afRender(); $("#afDlg").showModal(); $("#afQ").focus(); });
$("#afQ").addEventListener("input", afRender);
$("#afList").addEventListener("click", (e) => {
  const h = e.target.closest("[data-af]"); if (h) { afOpen = afOpen === h.dataset.af ? "" : h.dataset.af; return afRender(); }
  const pc = e.target.closest("[data-afpc]"); if (pc) { $("#afDlg").close(); openInfo(pc.dataset.afpc); }
});

// ---------- ตัวติดตั้งพร้อมใช้ (ฝังกุญแจใช้ครั้งเดียว) ----------
$("#onceGo").addEventListener("click", async () => {
  const b = $("#onceGo"), warn = $("#onceWarn"), out = $("#onceOut");
  b.disabled = true; warn.hidden = true; out.hidden = true; b.textContent = "กำลังสร้าง…";
  try {
    const r = await api("/api/setuponce", { name: $("#onceName").value });
    out.hidden = false;
    out.innerHTML = `สร้างแล้ว: <code>${esc(r.file)}</code> ในโฟลเดอร์ <code>${esc(r.dir)}</code>`;
    warn.hidden = false;
    warn.textContent = `กุญแจในไฟล์หมดอายุ ${fmtWhen(r.exp)} — ส่งให้ลูกค้าและให้ติดตั้งภายในเวลานี้`;
  } catch (e) {
    warn.hidden = false; warn.textContent = e.message;
  }
  b.disabled = false; b.textContent = "สร้างไฟล์";
});

// ---------- ตัวสร้างไฟล์ติดตั้ง ----------
let mkList = [], mkScripts = [];
const MK_ST = { wait: "ยังไม่ใช้", part: "ใช้บางส่วน", done: "ลงครบแล้ว", expired: "หมดอายุ", revoked: "เพิกถอนแล้ว" };
const MK_CLS = { wait: "act", part: "mid", done: "ok", expired: "", revoked: "bad" };
const mkPick = (box) => box.querySelector('[aria-pressed="true"]');
function mkSeg(box, btn) { box.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", b === btn ? "true" : "false")); }

function mkDefs() { try { return JSON.parse(ls("rd.mkdef", "") || "{}"); } catch { return {}; } }
function mkForm() {
  return {
    keyHours: +mkPick($("#mkLife")).dataset.h,
    quota: Math.max(0, +$("#mkQuota").value || 0),
    fileDays: Math.max(0, +$("#mkFx").value || 0),
    count: Math.min(20, Math.max(1, +$("#mkCount").value || 1)),
    groupId: $("#mkGrp").value, prefix: $("#mkPre").value.trim(),
    pwMode: mkPick($("#mkPwM")).dataset.m, pw: $("#mkPw").value,
    noUpd: !$("#mkUpd").checked,
    scripts: [...$$("#mkScr input:checked")].map((c) => +c.value),
  };
}
function mkSumTxt() {
  const f = mkForm(), h = f.keyHours, g = (groups.find((x) => x.id === f.groupId) || {}).name;
  const life = h >= 24 ? h / 24 + " วัน" : h + " ชม.";
  const q = f.quota === 0 ? "ไม่จำกัดเครื่อง" : f.quota + " เครื่อง";
  let t = `${f.count} ไฟล์ · กุญแจละ ${q} · หมดอายุใน ${life}`;
  if (f.fileDays) t += ` · ตัวไฟล์หมด ${f.fileDays} วัน`;
  if (g) t += ` · เข้ากลุ่ม ${g}`;
  if (f.scripts.length) t += ` · รัน ${f.scripts.length} สคริปต์`;
  if (f.noUpd) t += " · ปิดอัปเดตอัตโนมัติ";
  return t;
}
function mkPaintForm() {
  $("#mkSum").textContent = mkSumTxt();
  $("#mkPw").hidden = mkPick($("#mkPwM")).dataset.m !== "manual";
  const p = $("#mkPre").value.trim();
  $("#mkPreEx").textContent = p ? `จะได้ ${p}DESKTOP-K2P9` : "เห็นแล้วรู้เลยว่าเครื่องของที่ไหน";
}
function mkFillGroups() {
  const sel = $("#mkGrp"), cur = sel.value;
  sel.innerHTML = '<option value="">— ไม่เข้ากลุ่ม —</option>' + groups.map((g) => `<option value="${esc(g.id)}">${esc(g.name)}</option>`).join("");
  sel.value = cur;
}
function mkFillScripts() {
  const box = $("#mkScr");
  if (!mkScripts.length) { box.innerHTML = '<span class="fine">ยังไม่มีสคริปต์ในคลัง — เพิ่มได้ที่หน้าเครื่องทั้งหมด → Run Script</span>'; return; }
  const on = new Set([...$$("#mkScr input:checked")].map((c) => c.value));
  box.innerHTML = '<div class="mk-scr">' + mkScripts.map((l) =>
    `<label class="mk-chk"><input type="checkbox" value="${l.id}"${on.has(String(l.id)) ? " checked" : ""}><span>${esc(l.name)}</span></label>`).join("") + "</div>";
}
function mkRows() {
  const tb = $("#mkRows");
  if (!mkList.length) { tb.innerHTML = '<tr><td colspan="6" class="fine">ยังไม่ได้สร้างไฟล์ไหน</td></tr>'; return; }
  tb.innerHTML = mkList.map((b) => {
    const exp = b.fileExp && new Date(b.fileExp) < new Date(b.keyExp) ? b.fileExp : b.keyExp;
    const quota = b.quota === 0 ? "∞" : b.quota;
    const acts = b.st === "revoked" || b.st === "expired"
      ? `<button class="ghost sm" data-mk="again" data-id="${b.id}">สร้างซ้ำ</button> <button class="ghost sm mk-dg" data-mk="del" data-id="${b.id}">ลบรายการ</button>`
      : `<button class="ghost sm" data-mk="dir" data-id="${b.id}">เปิดโฟลเดอร์</button> <button class="ghost sm mk-dg" data-mk="revoke" data-id="${b.id}">เพิกถอน</button>`;
    const sub = [b.cust, b.phone].filter(Boolean).join(" · ");
    return `<tr><td class="nm">${esc(b.name)}${sub ? `<br><span class="fine">${esc(sub)}</span>` : ""}<br><code>${esc(b.file || "—")}</code></td>
      <td class="num">${fmtWhen(b.created)}</td><td class="num">${fmtWhen(exp)}</td>
      <td class="num">${b.used} / ${quota}</td>
      <td><span class="wchip ${MK_CLS[b.st]}">${MK_ST[b.st]}</span></td><td>${acts}</td></tr>`;
  }).join("");
}
function mkPaint() {
  const n = (st) => mkList.filter((b) => b.st === st).length;
  $("#mkCounts").textContent = `ยังไม่ใช้ ${n("wait")} · ใช้บางส่วน ${n("part")} · ลงครบแล้ว ${n("done")}`;
  $("#nbMk").textContent = mkList.filter((b) => b.st === "wait" || b.st === "part").length || "";
  mkRows();
}
async function mkRender() {
  mkFillGroups(); mkPaintForm();
  try { const r = await api("/api/scripts", {}); mkScripts = r.lib || []; } catch {}
  mkFillScripts();
  try { const r = await api("/api/installers", {}); mkList = r.items || []; mkPaint(); } catch (e) { $("#mkMsg").hidden = false; $("#mkMsg").textContent = e.message; }
}
async function mkAct(action, id) {
  try { const r = await api("/api/installers", { action, id }); mkList = r.items || []; mkPaint(); }
  catch (e) { $("#mkMsg").hidden = false; $("#mkMsg").textContent = e.message; }
}
$("#mkLife").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { mkSeg($("#mkLife"), b); mkPaintForm(); } });
$("#mkPwM").addEventListener("click", (e) => { const b = e.target.closest("button"); if (b) { mkSeg($("#mkPwM"), b); mkPaintForm(); } });
["#mkQuota", "#mkFx", "#mkCount", "#mkPre"].forEach((q) => $(q).addEventListener("input", mkPaintForm));
$("#mkUpd").addEventListener("change", mkPaintForm);
$("#mkScr").addEventListener("change", mkPaintForm);
$("#mkReload").addEventListener("click", mkRender);
$("#mkDef").addEventListener("click", () => { lsSet("rd.mkdef", JSON.stringify(mkForm())); $("#mkMsg").hidden = false; $("#mkMsg").textContent = "บันทึกเป็นค่าตั้งต้นแล้ว — หน้ามือถือจะใช้ชุดนี้"; });
$("#mkRows").addEventListener("click", (e) => {
  const b = e.target.closest("[data-mk]"); if (!b) return;
  const it = mkList.find((x) => x.id === b.dataset.id);
  if (b.dataset.mk === "dir") { api("/api/opendir", { id: it.id }).catch(() => {}); return; }
  if (b.dataset.mk === "again") { $("#mkName").value = it.name; $("#mkCust").value = it.cust || ""; $("#mkPhone").value = it.phone || ""; $("#mkNote").value = it.note || ""; $("#mkPre").value = it.prefix || ""; $("#mkGrp").value = it.groupId || ""; mkPaintForm(); $("#mkName").focus(); return; }
  if (b.dataset.mk === "revoke" && !confirm(`เพิกถอน "${it.name}" ?\n\nไฟล์นี้จะใช้ลงเครื่องใหม่ไม่ได้อีก เครื่องที่ลงไปแล้วไม่กระทบ`)) return;
  if (b.dataset.mk === "del" && !confirm(`ลบรายการ "${it.name}" และไฟล์ทิ้ง ?`)) return;
  mkAct(b.dataset.mk, b.dataset.id);
});
$("#mkGo").addEventListener("click", async () => {
  const btn = $("#mkGo"), msg = $("#mkMsg");
  const req = Object.assign(mkForm(), { name: $("#mkName").value, cust: $("#mkCust").value, phone: $("#mkPhone").value, note: $("#mkNote").value });
  btn.disabled = true; btn.textContent = "กำลังสร้าง…"; msg.hidden = true;
  try {
    const r = await api("/api/installers", { action: "create", req });
    const made = r.made || [];
    msg.hidden = false;
    msg.textContent = (r.warn ? r.warn + " · " : "") + `สร้างแล้ว ${made.length} ไฟล์ ใน ${made[0] ? made[0].dir : ""}`;
    await mkRender();
  } catch (e) { msg.hidden = false; msg.textContent = e.message; }
  btn.disabled = false; btn.textContent = "สร้างไฟล์";
});

// ---------- หน้าเครื่องมือ: กางเครื่องมือทั้งหมดเป็นการ์ด แทนเมนูที่ต้องกดเปิด ----------
const TOOL_CARDS = [
  ["mManual", "link", "manual", "พิมพ์ IP หรือ RustDesk ID เพื่อรีโมทเครื่องที่ยังไม่อยู่ในรายการ"],
  ["mInbox", "inbox", "inbox", "ไฟล์ที่เครื่องลูกส่งมารอรับอยู่ที่นี่"],
  ["mDevs", "search", "dv_find", "ค้นจากชื่อ รุ่น SN IP หรือ MAC ของอุปกรณ์ทุกเครื่องในวง"],
  ["mAppFind", "search", "af_title", "ดูว่าโปรแกรมตัวไหนลงอยู่ที่เครื่องไหนบ้าง เทียบเวอร์ชันได้"],
  ["mScripts", "term", "sc_title", "ยิงคำสั่งไปหลายเครื่องพร้อมกัน ดูผลรายเครื่อง"],
  ["mExport", "table", "exp_assets", "ออกเป็นไฟล์ Excel ทั้งฟลีต"],
];
function paintTools() {
  const box = $("#toolGrid");
  if (!box) return;
  box.innerHTML = TOOL_CARDS.filter(([id]) => $("#" + id)).map(([id, icon, key, desc]) =>
    `<button class="toolcard" type="button" data-tool="${id}"><span class="tc-i">${ic(icon)}</span>
      <span class="tc-t"><b>${esc(t(key))}</b><span>${esc(desc)}</span></span></button>`).join("");
}
$("#toolGrid").addEventListener("click", (e) => {
  const b = e.target.closest("[data-tool]");
  if (b) $("#" + b.dataset.tool).click(); // ใช้ปุ่มเดิม ตัวจัดการเหตุการณ์เดิมทั้งหมด
});

// ย้ายความปลอดภัย ธีม ภาษา ออกจากระบบ ปิดโปรแกรม เข้าหมวด "ทั่วไป" ของหน้าตั้งค่า
// ย้ายทั้ง element จึงไม่ต้องต่อสายเหตุการณ์ใหม่
(function moveGeneral() {
  const rows = $("#genRows");
  if (!rows) return;
  const grab = (sel) => { const el = $(sel); if (el) rows.append(el); };
  ["#secBtn", "#themeBtn"].forEach(grab);
  const lang = $("#langSeg");
  if (lang) { const w = document.createElement("div"); w.className = "genrow"; w.append(lang); rows.append(w); }
  const hr = document.createElement("div"); hr.className = "gensep"; rows.append(hr);
  ["#mLogout", "#mQuit"].forEach(grab);
})();

// จุดเตือนความปลอดภัยย้ายมาอยู่ที่เมนูตั้งค่าในแถบข้าง
new MutationObserver(() => {
  const src = $("#secDot2") || $("#secDot"), dot = $("#secDotNav");
  if (src && dot) dot.hidden = src.hidden;
}).observe(document.body, { attributes: true, subtree: true, attributeFilter: ["hidden"] });
