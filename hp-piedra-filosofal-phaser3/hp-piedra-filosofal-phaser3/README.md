# Harry Potter y la Piedra Filosofal — Esqueleto Modular 2.5D (Phaser 3 + Vite)

Proyecto base profesional listo para escalar a los 17 capítulos del libro con estética **tradigital de álbum ilustrado** (sin negro puro, grano de papel prensado en frío e iluminación 2D dinámica) y controles 100 % táctiles para móvil y tablet.

## 1. Arrancar en local y probar en tu móvil o tablet

Necesitas tener instalado **Node.js 18+**.

```bash
npm install
npm run dev
```

Al ejecutarse con `--host`, Vite mostrará en la terminal una dirección `Network: http://192.168.x.x:5173/`.
Ábrela directamente desde el navegador de tu tablet o móvil (en la misma red Wi-Fi) y gíralo en horizontal.

## 2. Qué incluye este esqueleto ya funcionando

* **Motor 2.5D guiado por datos (`RoomScene.js`):** Carga cualquier escenario desde `public/assets/rooms/<id>/room.json` con paralaje, polígono transitable (`Walkbox25D`), escalado por profundidad, Z-sorting e iluminación `Light2D`.
* **Dos escenarios de ejemplo conectados:**
  * `corridor_3f` (Cap. 9): Pasillo nocturno con Filch patrullando, escondite en tapiz, retrato parlante, compañeros (Hermione y Ron) siguiéndote y puerta prohibida que se abre lanzando **Alohomora**.
  * `privet_drive` (Cap. 1): Privet Drive de noche con Dumbledore, farolas apagables con el Apagador y la profesora McGonagall en forma de gato.
* **Shader WebGL tradigital (`TradigitalPaperFX.js`):** Aplica grano de papel de acuarela prensado en frío, elimina cualquier negro puro desplazando sombras a ciruela cálido y añade viñeteado teatral.
* **Reconocedor táctil de varita ($1 Unistroke en `WandGestureSystem.js`):** Permite trazar *Alohomora*, *Wingardium Leviosa*, *Lumos* y *Desilusionador* con el dedo pausando el fondo limpiamente (`SpellOverlayScene`).
* **Interfaz paralela (`HUDScene.js`):** Joystick flotante invisible a la izquierda, toque directo en el suelo, medallones táctiles derechos, barra de sigilo y Diario de pistas.
* **Autoguardado (`SaveManager.js`) y soporte PWA (`vite-plugin-pwa`).**

## 3. Cómo sustituir los gráficos provisionales por tus ilustraciones

1. Exporta tu fondo pintado a `1920x720` en formato `.webp` (o `.png`) y guárdalo en:
   `public/assets/rooms/corridor_3f/mid_street.webp`
2. *(Opcional recomendado)* Genera su mapa de normales con la herramienta gratuita **Laigter** y guárdalo al lado como:
   `public/assets/rooms/corridor_3f/mid_street_n.webp`
   `RoomScene.js` detecta automáticamente ambos archivos y activa la iluminación con relieve `Light2D`.
3. Coloca el primer plano (cortinas, velas o marco teatral transparente) en:
   `public/assets/rooms/corridor_3f/fg_curtain.webp`

## 4. Cómo añadir una habitación nueva (Caps. 1 al 17)

1. Crea una carpeta nueva en `public/assets/rooms/mi_sala/`.
2. Copia `room.json`, ajusta el polígono `walkbox`, las luces, las patrullas y los `hotspots`.
3. Añade los nodos de diálogo en `src/narrative/stories.js` (o compila tus archivos `.ink` con `inklecate` para cargarlos en `NarrativeBridge.js`).
