# APK Android (Trusted Web Activity)

Pembungkus Android untuk PWA di https://ruang-produktivitas.vercel.app. APK hanya membuka situs,
jadi setiap deploy ke Vercel langsung sampai ke pengguna APK tanpa perlu kirim APK baru.
Build ulang hanya perlu bila ikon, nama, warna, atau domain berubah.

## Build

```
cd android
npm install
npm run build
```

Butuh JDK 17 di `~/.bubblewrap/jdk/` (atau set `BUBBLEWRAP_JDK`) dan Android SDK
(`%LOCALAPPDATA%\Android\Sdk` atau set `ANDROID_HOME`). Hasil: `dist/ruang-produktivitas.apk`.
Nomor versi naik otomatis (`version.json`).

## Kunci tanda tangan — WAJIB dicadangkan

- `ruang-release.keystore` dan `keystore.local.json` (berisi password) tidak masuk git.
- Simpan cadangan keduanya di tempat aman (mis. Google Drive pribadi / password manager).
- Kalau hilang, APK baru tidak bisa memperbarui APK yang sudah terpasang (pengguna harus uninstall dulu),
  dan `public/.well-known/assetlinks.json` harus diganti dengan sidik jari kunci baru.

## assetlinks.json

`dist/assetlinks.json` disalin ke `public/.well-known/assetlinks.json`. File ini membuat aplikasi tampil
layar penuh tanpa bilah alamat. Package id: `com.ruangproduktivitas.app` (jangan diubah).
