# 🎄 Identificador de Regalos QR — Navidad

Página web estática (100% compatible con **GitHub Pages**) para generar stickers QR secretos para regalos de Navidad. Quien escanee el QR verá un cofre interactivo inspirado en la apertura de sobres de Pokémon TCG Pocket: deberá tocarlo varias veces (con animaciones, partículas y sonidos sintetizados) hasta revelar a quién pertenece el regalo.

## Características
- **Tokens encriptados**: El nombre de la persona y el nivel de rareza van cifrados en un token compacto (`?g=TOKEN` o `/TOKEN`) para no dar pistas en la URL ni en el sticker.
- **3 Niveles de rareza**:
  - 🎁 **Básico**: 1 a 3 toques aleatorios.
  - ✨ **Cool**: 3 a 5 toques aleatorios con brillo cian/violeta.
  - 🌟 **Súper Legendario**: 5 a 8 toques aleatorios con rayos prismáticos y tarjeta holográfica dorada.
- **Generador de Stickers QR en PNG**: Modo *Sticker Navideño* (con código de control discreto `#XXXX` para que quien envuelve no confunda los paquetes) y modo *Solo QR*, además de hoja imprimible (`🖨️ Imprimir hoja`).
- **Responsive**: Configura e imprime tus stickers desde PC y ábrelos desde cualquier celular.

## Cómo hostear gratis en GitHub Pages
1. Crea un repositorio en GitHub y sube todos los archivos de esta carpeta (`index.html`, `404.html`, `styles.css`, `js/`).
2. Ve a **Settings → Pages** en tu repositorio.
3. En **Source**, selecciona **Deploy from a branch**, elige `main` y la carpeta `/ (root)` y guarda.
4. En menos de un minuto tu página estará en línea en `https://tu-usuario.github.io/tu-repo/`.
