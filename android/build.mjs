// Build APK Android (Trusted Web Activity) untuk PWA Ruang Produktivitas.
// Jalankan: cd android && npm run build
// Hasil: android/dist/ruang-produktivitas.apk dan android/dist/assetlinks.json
import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { existsSync } from 'node:fs'
import { mkdir, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { join, resolve } from 'node:path'
import {
  AndroidSdkTools, Config, ConsoleLog, DigitalAssetLinks, JdkHelper, KeyTool, TwaGenerator, TwaManifest,
} from '@bubblewrap/core'

const HOST = 'ruang-produktivitas.vercel.app'
const PACKAGE_ID = 'com.ruangproduktivitas.app' // permanen: jangan diubah setelah dibagikan
const VERSION_FILE = resolve('version.json')
const SECRETS = resolve('keystore.local.json') // password keystore — JANGAN di-commit
const KEYSTORE = resolve('ruang-release.keystore') // JANGAN di-commit, simpan cadangannya
const ALIAS = 'ruang'
const PROJECT = resolve('project')
const DIST = resolve('dist')

const log = new ConsoleLog('build')

async function findJdk() {
  const base = join(homedir(), '.bubblewrap', 'jdk') // JDK 17 Temurin hasil unduhan
  return join(base, (await readdir(base))[0])
}

const jdkPath = process.env.BUBBLEWRAP_JDK || (await findJdk())
const sdkPath = process.env.ANDROID_HOME || join(process.env.LOCALAPPDATA ?? homedir(), 'Android', 'Sdk')
// keytool/java dipanggil lewat PATH oleh Bubblewrap.
process.env.JAVA_HOME = jdkPath
process.env.PATH = `${join(jdkPath, 'bin')}${process.platform === 'win32' ? ';' : ':'}${process.env.PATH}`
// Jangan pernah mencetak password: pesan error perintah keytool/apksigner memuatnya.
process.on('uncaughtException', (e) => { console.error('Gagal:', String(e?.stderr || e?.message || e).replace(/(pass\S*\s+)"?[^\s"]+"?/gi, '$1***')); process.exit(1) })
process.on('unhandledRejection', (e) => { console.error('Gagal:', String(e?.stderr || e?.message || e).replace(/(pass\S*\s+)"?[^\s"]+"?/gi, '$1***')); process.exit(1) })
const config = new Config(jdkPath, sdkPath)
const jdk = new JdkHelper(process, config)
// Dibuat langsung: validasi bawaan Bubblewrap tidak mengenali tata letak SDK Android Studio (cmdline-tools/latest).
const sdk = new AndroidSdkTools(process, config, jdk, log)
const keytool = new KeyTool(jdk, log)

// 1. Keystore (dibuat sekali, dipakai untuk semua versi berikutnya).
let secrets
if (existsSync(SECRETS)) {
  secrets = JSON.parse(await readFile(SECRETS, 'utf8'))
} else {
  const pw = randomBytes(18).toString('base64url')
  secrets = { password: pw, keypassword: pw }
  await writeFile(SECRETS, JSON.stringify(secrets, null, 2))
}
if (!existsSync(KEYSTORE)) {
  log.info('Membuat keystore baru…')
  await keytool.createSigningKey({
    path: KEYSTORE, alias: ALIAS, password: secrets.password, keypassword: secrets.keypassword,
    fullName: 'Ruang Produktivitas', organizationalUnit: 'Apeiron', organization: 'Apeiron', country: 'ID',
  })
}
const keyInfo = await keytool.keyInfo({ path: KEYSTORE, alias: ALIAS, password: secrets.password, keypassword: secrets.keypassword })
const sha256 = keyInfo.fingerprints.get('SHA256')

// 2. Versi: naik otomatis setiap build.
const version = existsSync(VERSION_FILE) ? JSON.parse(await readFile(VERSION_FILE, 'utf8')) : { code: 0, name: '1.0.0' }
version.code += 1
await writeFile(VERSION_FILE, JSON.stringify(version, null, 2) + '\n')

// 3. Proyek Android dari manifest PWA yang sudah live.
const twa = await TwaManifest.fromWebManifest(`https://${HOST}/manifest.webmanifest`)
Object.assign(twa, {
  packageId: PACKAGE_ID,
  host: HOST,
  name: 'Ruang Produktivitas',
  launcherName: 'Ruang',
  startUrl: '/',
  themeColor: twa.themeColor, // #023047
  navigationColor: twa.themeColor,
  backgroundColor: twa.backgroundColor,
  display: 'standalone',
  orientation: 'portrait',
  fallbackType: 'customtabs',
  enableNotifications: false,
  // Wajib true: LauncherActivity bawaan selalu memasang pintasan "Kelola data", yang butuh ManageDataLauncherActivity terdaftar di manifest (kalau false → crash saat dibuka).
  enableSiteSettingsShortcut: true,
  signingKey: { path: KEYSTORE, alias: ALIAS },
  appVersionCode: version.code,
  appVersionName: `${version.name}.${version.code}`,
  fingerprints: [{ value: sha256, name: 'release' }],
})
await mkdir(PROJECT, { recursive: true })
await twa.saveToFile(join(PROJECT, 'twa-manifest.json'))
await new TwaGenerator().createTwaProject(PROJECT, twa, log)

// 4. Build + tanda tangan.
// Gradle dijalankan langsung (GradleWrapper Bubblewrap gagal menemukan gradlew.bat di Windows).
log.info('Gradle assembleRelease…')
await new Promise((ok, bad) => {
  const isWin = process.platform === 'win32'
  const child = spawn(isWin ? join(PROJECT, 'gradlew.bat') : './gradlew', ['assembleRelease', '--no-daemon'], {
    cwd: PROJECT, env: sdk.getEnv(), stdio: ['ignore', 'inherit', 'inherit'], shell: isWin,
  })
  child.on('exit', (code) => (code === 0 ? ok() : bad(new Error(`Gradle keluar dengan kode ${code}`))))
})

await mkdir(DIST, { recursive: true })
const unsigned = join(PROJECT, 'app', 'build', 'outputs', 'apk', 'release', 'app-release-unsigned.apk')
const aligned = join(DIST, 'aligned.apk')
const apk = join(DIST, 'ruang-produktivitas.apk')
await sdk.zipalign(unsigned, aligned)
await sdk.apksigner(KEYSTORE, secrets.password, ALIAS, secrets.keypassword, aligned, apk)
await rm(aligned, { force: true })

// 5. assetlinks.json untuk situs (agar tampil layar penuh tanpa bilah alamat).
await writeFile(join(DIST, 'assetlinks.json'), DigitalAssetLinks.generateAssetLinks(PACKAGE_ID, sha256) + '\n')

log.info(`Selesai. Versi ${version.name}.${version.code} (code ${version.code}).`)
log.info(`APK: ${apk}`)
log.info(`SHA-256: ${sha256}`)
