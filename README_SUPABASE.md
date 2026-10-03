# Blacklist Seller — Supabase

เวอร์ชันนี้ใช้ Supabase เป็นแหล่งข้อมูลหลักของเว็บ และไม่มีข้อมูลรายงาน/อุทธรณ์ตัวอย่างในโปรเจกต์

## ข้อมูลที่เก็บใน Supabase

### reports
- name
- bank_name
- account_no
- id_card
- amount
- times
- category
- date
- detail
- phone
- evidence_url
- reporter_user_id
- created_at

### appeals
- report_name
- account
- reason
- detail
- evidence
- contact
- status
- date
- appellant_user_id
- created_at

### app_options
ใช้เก็บตัวเลือกที่หน้าเว็บใช้ เช่น ธนาคาร ประเภทการโกง และเหตุผลการอุทธรณ์ เพื่อไม่ต้องฝังรายการตัวเลือกไว้เป็นข้อมูล mock ในหน้าเว็บ

## ตั้งค่า

1. สร้าง Project ใน Supabase
2. เปิด SQL Editor
3. รัน `supabase_schema.sql` เพียงครั้งเดียว
4. รัน `supabase_username_uniqueness.sql` และ `supabase_appeals_auth_policy.sql`
5. สร้าง `.env.local` จาก `.env.example`
6. ใส่ `VITE_SUPABASE_URL` และ `VITE_SUPABASE_ANON_KEY` หรือ `VITE_SUPABASE_PUBLISHABLE_KEY`
7. รัน `npm install`
8. รัน `npm run dev`

สำหรับ Vercel ให้เพิ่ม environment variables เดียวกันใน Project Settings > Environment Variables โดยตั้งค่าให้ครอบคลุม Production และ Preview แล้ว redeploy หลังบันทึก ใช้เฉพาะ anon/public หรือ publishable key ห้ามใช้ `service_role` key ใน frontend

## Authentication

ระบบสมาชิกใช้ Supabase Auth แบบอีเมลและรหัสผ่าน เปิด Email provider ใน Supabase ก่อนใช้งาน

ตั้งค่า Site URL และ Redirect URLs ใน Auth > URL Configuration ให้ครอบคลุม URL ที่ใช้งานจริง เช่น `https://black-list-rosy.vercel.app/` และ URL สำหรับ dev server การกู้รหัสผ่านจะ redirect กลับมายัง origin ของเว็บไซต์

หากเปิด Confirm email ผู้สมัครต้องกดยืนยันจากอีเมลก่อนเข้าสู่ระบบ

## หมายเหตุ

`supabase_seed.sql` ไม่มีข้อมูลบุคคลหรือข้อมูลรายงานจำลอง ระบบเริ่มต้นด้วยฐานข้อมูลว่าง และข้อมูลจริงจะถูกสร้างจากการใช้งานเว็บเท่านั้น
