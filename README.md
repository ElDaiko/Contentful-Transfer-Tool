# Contentful Transfer Tool

Transfiere entradas de cualquier Content Type entre ambientes o espacios en Contentful con configuración visual fácil.

## ⚡ Configuración Rápida (Recomendado)

**Edita las variables en la parte superior del archivo `index.js`:**

```javascript
// 🎯 CONFIGURACIÓN RÁPIDA - Cambia estos valores según tus necesidades
const DEFAULT_CONTENT_TYPE = "nolSignosDelHoroscopo";
const TARGET_ENTRY_ID = ""; // Entrada específica por ID
const TARGET_ENTRY_SLUG = "aries"; // O por slug
const FIELDS_TO_TRANSFER = [
  "spotifyUrl",
  // "descripcionDelSigno", // Descomenta los que necesites
  // "imagenPrediccionDelDia", // Asset reference
];
// DEJAR VACÍO [] PARA TRANSFERIR TODOS LOS CAMPOS AUTOMÁTICAMENTE

const LOCALE_CONFIG = {
  SOURCE_LOCALE: "es-CO",
  TARGET_LOCALE: "es-CO", // Mismo locale por defecto
  ENABLE_LOCALE_MAPPING: false, // Cambiar a true para mapear locales
};

const TRANSFER_CONFIG = {
  AUTO_PUBLISH: false,
  DEFAULT_MODE: "same-space",
  DRY_RUN: false, // Solo mostrar cambios sin ejecutar
};
```

Luego simplemente ejecuta: `npm start`

## 🚀 Configuración Avanzada

### 1. Content Type (CONFIGURABLE)

Por defecto transfiere `nolSignosDelHoroscopo`, pero puedes cambiarlo:

```bash
# Usar el content type por defecto
npm start

# Especificar otro content type
npm start -- --content-type=nolBannerPrincipal
npm start -- --content-type=nolArticulos
```

### 2. Para transferir entre ambientes (mismo espacio)

```javascript
const SAME_SPACE_CONFIG = {
  SPACE_ID: "tu-space-id",
  CMA_TOKEN: "tu-token",
  SRC_ENV: "develop",
  DST_ENV: "master",
};
```

### 3. Para transferir entre espacios diferentes

```javascript
const CROSS_SPACE_CONFIG = {
  SRC_SPACE: {
    SPACE_ID: "espacio-origen-id",
    CMA_TOKEN: "token-origen",
    ENV: "master",
  },
  DST_SPACE: {
    SPACE_ID: "espacio-destino-id",
    CMA_TOKEN: "token-destino",
    ENV: "master",
  },
  // Mapeo de locales: origen -> destino
  LOCALE_MAPPING: {
    "es-CO": "es-VE", // De Colombia a Venezuela
    "en-US": "en-US", // Mantener igual
    // Agrega más mapeos según necesites
  },
};
```

### 4. Campos a transferir (incluye referencias automáticas)

```javascript
const FIELD_IDS = [
  "descripcionDelSigno",
  "fechaDelSigno",
  "tituloPrediccionDelDia",
  "descripcionPrediccionDelDia",
  "detallesDeLaPrediccion",
  "semanaDePublicacion",
  "fechaDePublicacion",
  "spotifyUrl",
  "metaImagen", // ✅ Referencia a Asset - se maneja automáticamente
  "imagenPrediccionDelDia", // ✅ Referencia a Asset - se maneja automáticamente
];
```

**Nota**: Los campos de referencia a Assets se detectan y mapean automáticamente por `fileName`. Solo agrega el fieldId a la lista.

### 5. Publicación automática

Usa el flag `--publish` para publicar automáticamente las entradas que ya estaban publicadas en el origen.

### 6. Mapeo de locales (solo entre espacios)

Cuando transfires entre espacios diferentes, puedes mapear locales del origen al destino. Útil cuando el espacio destino tiene códigos de locale diferentes (ej: "es-CO" → "es-VE").

## 📋 Uso

### Método 1: Configuración Rápida (Recomendado)

1. Edita las variables en `index.js`
2. Ejecuta: `npm start`

### Método 2: Parámetros de línea de comandos

```bash
# Casos básicos
npm start                                    # Usar configuración del archivo
npm start -- --dry-run                      # Solo mostrar qué se haría
npm start -- --content-type=nolBannerPrincipal  # Content type específico

# Entradas específicas
npm start -- --entry-id=2nXUOke2PhbXDgWaQfhNSi      # Por ID
npm start -- --entry-slug=aries                      # Por slug

# Transferencias entre espacios
npm start -- --mode=cross-space
npm start -- --mode=cross-space --entry-slug=virgo

# Publicación automática
npm start -- --publish
npm start -- --entry-slug=leo --publish

# Combinaciones avanzadas
npm start -- --content-type=nolArticulos --mode=cross-space --entry-slug=articulo-test --dry-run
```

## 🔧 Scripts

```bash
# Scripts básicos
npm run sync-environments        # Entre ambientes (nolSignosDelHoroscopo)
npm run sync-spaces             # Entre espacios (nolSignosDelHoroscopo)
npm run sync-environments-publish  # Entre ambientes + publicar
npm run sync-spaces-publish        # Entre espacios + publicar

# Con content type personalizado
npm start -- --content-type=nolBannerPrincipal
npm start -- --mode=cross-space --content-type=nolArticulos --publish
```

## 💡 Ejemplos de uso

### Casos comunes con configuración rápida:

**1. Transferir un signo específico entre ambientes:**

```javascript
const TARGET_ENTRY_SLUG = "aries";
const TRANSFER_CONFIG = { DEFAULT_MODE: "same-space" };
```

**2. Transferir banners entre espacios (mismos locales):**

```javascript
const DEFAULT_CONTENT_TYPE = "nolBannerPrincipal";
const TRANSFER_CONFIG = { DEFAULT_MODE: "cross-space" };
const LOCALE_CONFIG = { ENABLE_LOCALE_MAPPING: false }; // Mantener locales
```

**3. Transferir con mapeo de locales (Colombia → Venezuela):**

```javascript
const LOCALE_CONFIG = {
  ENABLE_LOCALE_MAPPING: true,
  SOURCE_LOCALE: "es-CO",
  TARGET_LOCALE: "es-VE",
};
const TRANSFER_CONFIG = { DEFAULT_MODE: "cross-space" };
```

**5. Hacer prueba sin modificar nada:**

```javascript
const TARGET_ENTRY_SLUG = "leo";
const TRANSFER_CONFIG = { DRY_RUN: true };
```

**6. Solo transferir campos específicos:**

```javascript
const FIELDS_TO_TRANSFER = ["titulo", "descripcion", "imagenPrincipal"];
```

**7. Transferir TODOS los campos automáticamente:**

```javascript
const FIELDS_TO_TRANSFER = []; // Array vacío = todos los campos
const TARGET_ENTRY_SLUG = "aries";
```

### Casos con parámetros CLI:

```bash
# 1. Transferir solo Aries entre ambientes
npm start -- --entry-slug=aries

# 2. Ver qué pasaría al transferir banners
npm start -- --content-type=nolBannerPrincipal --dry-run

# 3. Transferir artículo específico entre espacios y publicar
npm start -- --content-type=nolArticulos --mode=cross-space --entry-id=123abc --publish

# 4. Transferir Virgo entre espacios en modo prueba
npm start -- --entry-slug=virgo --mode=cross-space --dry-run
```

## 🔧 Características adicionales

- **📝 Campos flexibles**: Lista específica o transferir TODOS automáticamente
- **📄 Rich Text inteligente**: Procesa assets y entradas embebidas automáticamente
- **🎯 Entradas específicas**: Por ID o slug
- **🔄 Referencias automáticas**: Assets y Entries se transfieren automáticamente
- **📝 Rich Text completo**: Assets/entradas embebidas en Rich Text se procesan recursivamente
- **🌍 Mapeo de locales**: Opcional Colombia → Venezuela o mantener originales
- **📝 Dry Run**: Ver cambios sin ejecutarlos
- **📊 Logs detallados**: Seguimiento completo del proceso
- **⚡ Configuración visual**: Variables claras en la parte superior
- **🔒 Modo seguro**: Verificación antes de sobrescribir
- **🌐 Locales flexibles**: Activar/desactivar mapeo según necesidad

**Modos de locales:**

- **Sin mapeo** (por defecto): Mantiene los locales originales es-CO → es-CO
- **Con mapeo**: Transforma locales es-CO → es-VE cuando `ENABLE_LOCALE_MAPPING: true`

**Rich Text avanzado:**

- **Assets embebidos**: Imágenes y archivos incrustados en Rich Text se transfieren automáticamente
- **Entradas enlazadas**: Referencias a otras entradas dentro del Rich Text se procesan recursivamente
- **Estructura preservada**: Mantiene toda la estructura del documento Rich Text intacta

Eso es todo. Solo cambia las variables según necesites y ejecuta `npm start`.
