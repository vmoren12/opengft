# opengft

**Regals digitals que s'obren amb els dits.** Estira la cinta, estripa el paper, aixeca la tapa i descobreix què hi ha a dins.

### [→ Obre l'app: vmoren12.github.io/opengft](https://vmoren12.github.io/opengft/)

[Castellano](#castellano) · [English](#english)

![El regal embolicat, l'estudi amb les seccions del paper, l'etiqueta, la caixa oberta amb la palla i la targeta](docs/img/preview.jpg)

## Què fa

1. **Crea** un regal amb un missatge i, si vols, una foto, un enllaç, una nota amagada al dors o una data d'obertura.
2. **Embolica'l**: tria el paper, la cinta, el segell, la caixa i el sobre, amb acabat mat, setinat o brillant. Hi pots posar la teva paraula en lloc de la marca i penjar-hi una etiqueta, o treure-la.
3. **Comparteix** l'enllaç o el codi QR. Qui el rep pot obrir-lo, repetir-ho, respondre i desar un comprovant. No el pot editar.

Pensada per a mòbil i tauleta. A l'ordinador també funciona, amb el ratolí o amb la tecla Espai. La interfície és en català, castellà i anglès.

## Privacitat

No hi ha servidor, comptes, anuncis ni galetes. El regal sencer, foto inclosa, viatja dins de l'enllaç, darrere del símbol `#`, i el navegador no envia aquesta part al servidor.

- L'enllaç no està xifrat: qualsevol persona que el tingui pot veure el regal. No hi posis contrasenyes ni dades sensibles.
- La data d'obertura fa il·lusió, però no és un pany segur.
- Amb foto, l'enllaç és llarg i algunes aplicacions de missatgeria el poden tallar. Si passa, l'app avisa qui l'obre.

## Executa-la al teu ordinador

No cal instal·lar dependències ni compilar res. Només cal un servidor de fitxers estàtics, perquè els mòduls de JavaScript no es carreguen obrint el fitxer directament:

```sh
git clone https://github.com/vmoren12/opengft.git
cd opengft
python -m http.server 8000   # o bé: npx serve
```

Després obre <http://localhost:8000>.

## Estructura

```
index.html          Pàgina única
assets/             Estils, tipografies i imatges
src/
  main.js           Arrencada
  app.js            Càmera, llum, gestos i bucle principal
  config.js         Versió, autoria i adreça del repositori
  core/             Utilitats: codificació de l'enllaç, foto, desament local
  design/           Estils, colors, estampats, acabats i dades del regal
  scene/            El regal en 3D: cinta, paper, tapa, sobre i efectes
  ui/               Estudi, compartir, comprovant i diàlegs
  audio/            So sintetitzat al moment
  i18n/             Textos en català, castellà i anglès
vendor/             three.js i generador de codis QR
```

Per afegir un idioma, copia `src/i18n/en.js`, tradueix-lo i registra'l a `src/i18n/index.js`.

## Col·labora

Els errors i les propostes són benvinguts a [Issues](https://github.com/vmoren12/opengft/issues). L'app és gratuïta i ho continuarà sent. Els donatius estaran disponibles pròximament.

## Castellano

**Regalos digitales que se abren con los dedos.** Escribe un mensaje, añade una foto o un enlace, elige el papel y la cinta, y comparte el enlace. Quien lo recibe puede abrirlo, repetirlo, responder y guardar un comprobante, pero no editarlo. Sin cuentas, anuncios ni cookies: el regalo viaja dentro del enlace, que no está cifrado. [Abrir la app](https://vmoren12.github.io/opengft/).

## English

**Digital gifts you open with your fingers.** Write a message, add a photo or a link, choose the paper and ribbon, and share the link. Whoever receives it can open it, replay it, reply and save a keepsake, but not edit it. No accounts, ads or cookies: the gift travels inside the link, which is not encrypted. [Open the app](https://vmoren12.github.io/opengft/).

---

<sub>v1.2.0 · Creat per [vmoren12](https://github.com/vmoren12) · [Llicència MIT](LICENSE) · [Components de tercers](THIRD_PARTY_NOTICES.md) · [Canvis](CHANGELOG.md)</sub>
