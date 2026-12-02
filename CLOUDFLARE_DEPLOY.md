# คู่มือ Deploy แอป MY CATS ขึ้น Cloudflare (Phase 7)

## 1. ติดตั้งแพ็กเกจสำหรับ Cloudflare Workers (OpenNext)
รันคำสั่งนี้ในโฟลเดอร์โปรเจกต์ `family-cat-app`:

```bash
npm install -D @opennextjs/cloudflare wrangler
```

## 2. ล็อกอิน Cloudflare
```bash
npx wrangler login
```

## 3. ตั้งค่า Environment Variables
ในหน้า Cloudflare Dashboard (Workers & Pages -> `family-cat-app` -> Settings -> Variables and Secrets) หรือผ่าน CLI ให้เพิ่ม:
- `NEXT_PUBLIC_SUPABASE_URL` = `https://mzvhawzxgzocipgqfwzo.supabase.co`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` = `(Publishable / Anon Key ของคุณ)`
- `NEXT_PUBLIC_SITE_URL` = `https://<your-worker-subdomain>.workers.dev`

## 4. Build และ Deploy
```bash
npx opennextjs-cloudflare build
npx opennextjs-cloudflare deploy
```

## 5. อัปเดต Redirect URLs ใน Supabase
เมื่อได้ URL จริงจาก Cloudflare แล้ว ให้ไปที่ **Supabase Dashboard > Authentication > URL Configuration**:
- ตั้ง **Site URL** เป็น `https://<your-worker-subdomain>.workers.dev`
- เพิ่ม **Redirect URLs**: `https://<your-worker-subdomain>.workers.dev/auth/callback`
