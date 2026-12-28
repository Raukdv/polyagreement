# App Android (TWA)

La app Android abre https://poly.lngeneralservices.com en Chrome a pantalla
completa (Trusted Web Activity, generada con [Bubblewrap](https://github.com/GoogleChromeLabs/bubblewrap)).
No tiene código propio: cada deploy del sitio actualiza la app.

Solo `twa-manifest.json` está en el repo. El proyecto Gradle, los APK y la
llave de firma se generan aquí y git los ignora.

## Herramientas

- Bubblewrap CLI, JDK 17 y Android SDK (build-tools 36.1.0, platforms
  android-36), configurados en `~/.bubblewrap/config.json`.
- Bubblewrap exige JDK 17 exacto.

## Generar y compilar

```powershell
cd android
npx @bubblewrap/cli update --skipVersionUpgrade   # regenera el proyecto desde twa-manifest.json
npx @bubblewrap/cli build                         # pide las contraseñas de la llave
```

Para una versión nueva: sube `appVersionCode` (y `appVersionName`) en
`twa-manifest.json` antes de compilar.

## Llave de firma

- `android.keystore` (alias `polyagreement`) vive solo en esta carpeta y en
  una copia de respaldo fuera del repo. Sin ella no se puede actualizar la app.
- Nunca la subas al repo ni compartas sus contraseñas.
- La huella SHA-256 de su certificado va en
  `public/.well-known/assetlinks.json`; sin ese archivo la app muestra la barra
  de direcciones.
