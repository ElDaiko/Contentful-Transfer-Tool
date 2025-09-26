// npm i contentful-management
const contentful = require("contentful-management");
require('dotenv').config();

// ============================================================================
// 🎯 CONFIGURACIÓN RÁPIDA - Cambia estos valores según tus necesidades
// ============================================================================

// Content Type a procesar (déjalo vacío para usar el parámetro --content-type)
const DEFAULT_CONTENT_TYPE = "articulos"; /* "nolSignosDelHoroscopo"; */ // o "nolBannerPrincipal", "nolArticulos", etc.

// Entrada específica (déjalo vacío para procesar todas las entradas)
const TARGET_ENTRY_ID = "2kGm8qi71lXr6bn7oMjDAq"; // Ejemplo: "2nXUOke2PhbXDgWaQfhNSi"
const TARGET_ENTRY_SLUG = ""; /* "cuidado-femenino/menopausia-precoz/"; */ // Ejemplo: "aries", "virgo", etc.

// Campos específicos a transferir (comenta/descomenta según necesites)
// DEJAR VACÍO [] PARA TRANSFERIR TODOS LOS CAMPOS AUTOMÁTICAMENTE
const FIELDS_TO_TRANSFER = [
  /* "spotifyUrl", */
  // "descripcionDelSigno",
  // "fechaDelSigno",
  // "tituloPrediccionDelDia",
  // "descripcionPrediccionDelDia",
  // "detallesDeLaPrediccion",
  // "semanaDePublicacion",
  // "fechaDePublicacion",
  // "imagenPrediccionDelDia", // Asset reference
  // "imagenRecomendados", // Array of Assets
  // "autoPautaHoroscopo", // Entry reference
  // "metaImagen", // Asset reference
  // "metaTitulo",
  // "metaDescripcion",
  /* "contenidoArticulo", */
];

// Configuración de transferencia
const TRANSFER_CONFIG = {
  AUTO_PUBLISH: false, // Cambiar a true para publicar automáticamente
  DEFAULT_MODE: "same-space", // "same-space" o "cross-space"
  VERBOSE_LOGGING: true, // Logs detallados
  SKIP_EXISTING: false, // Saltar entradas que ya existen en destino
  DRY_RUN: false, // Solo mostrar qué se haría, sin ejecutar cambios
  BATCH_SIZE: 100, // Número de entradas a procesar por lote
  REMOVE_MISSING_REFERENCES: false, // Si es true, elimina referencias no encontradas del Rich Text
  CREATE_MISSING_REFERENCES: true, // Si es true, crea automáticamente las referencias faltantes
};

// Configuración de locales para transferencias entre espacios
const LOCALE_CONFIG = {
  SOURCE_LOCALE: "es-CO", // Locale principal del espacio origen
  TARGET_LOCALE: "es-CO", // Locale principal del espacio destino (mismo por defecto)
  FALLBACK_LOCALES: ["es-CO", "es-VE", "en-US"], // Locales de respaldo
  ENABLE_LOCALE_MAPPING: false, // Cambiar a true para activar mapeo de locales
};

// ============================================================================
// 📋 CONFIGURACIÓN AVANZADA - Solo modifica si necesitas cambios específicos
// ============================================================================

// Configuración para transferencia entre ambientes del mismo espacio
const SAME_SPACE_CONFIG = {
  SPACE_ID: process.env.CONTENTFUL_SAME_SPACE_ID || "YOUR_SPACE_ID_HERE",
  CMA_TOKEN: process.env.CONTENTFUL_SAME_SPACE_TOKEN || "YOUR_SAME_SPACE_TOKEN_HERE",
  SRC_ENV: "master",
  DST_ENV: "develop",
};

// Configuración para transferencia entre diferentes espacios
const CROSS_SPACE_CONFIG = {
  SRC_SPACE: {
    SPACE_ID: process.env.CONTENTFUL_SRC_SPACE_ID || "YOUR_SOURCE_SPACE_ID_HERE",
    CMA_TOKEN: process.env.CONTENTFUL_CROSS_SPACE_TOKEN || "YOUR_CROSS_SPACE_TOKEN_HERE",
    ENV: "develop", // o el ambiente que quieras del espacio origen
  },
  DST_SPACE: {
    SPACE_ID: process.env.CONTENTFUL_DST_SPACE_ID || "YOUR_DESTINATION_SPACE_ID_HERE",
    CMA_TOKEN: process.env.CONTENTFUL_CROSS_SPACE_TOKEN || "YOUR_CROSS_SPACE_TOKEN_HERE", // puede ser el mismo token si tienes acceso a ambos espacios
    ENV: "develop", // o el ambiente que quieras del espacio destino
  },
  // Mapeo de locales: origen → destino (solo si está habilitado)
  LOCALE_MAPPING: LOCALE_CONFIG.ENABLE_LOCALE_MAPPING
    ? {
        [LOCALE_CONFIG.SOURCE_LOCALE]: LOCALE_CONFIG.TARGET_LOCALE,
        // Agrega más mapeos según necesites
        // "en-US": "en-US", // Si quieres mantener el mismo locale
      }
    : {}, // Mapeo vacío = mantener locales originales
};

// Content Type a transferir - usa configuración rápida o parámetro CLI
const CONTENT_TYPE_ID =
  process.argv
    .find((arg) => arg.startsWith("--content-type="))
    ?.split("=")[1] || DEFAULT_CONTENT_TYPE;

// Entrada específica a transferir (configuración rápida o parámetros CLI)
const SPECIFIC_ENTRY_ID =
  process.argv.find((arg) => arg.startsWith("--entry-id="))?.split("=")[1] ||
  TARGET_ENTRY_ID;

const SPECIFIC_ENTRY_SLUG =
  process.argv.find((arg) => arg.startsWith("--entry-slug="))?.split("=")[1] ||
  TARGET_ENTRY_SLUG;

// Modo: 'same-space' para ambientes | 'cross-space' para espacios
const OPERATION_MODE =
  process.argv.find((arg) => arg.startsWith("--mode="))?.split("=")[1] ||
  TRANSFER_CONFIG.DEFAULT_MODE;

// Flag para publicación automática
const AUTO_PUBLISH =
  process.argv.includes("--publish") || TRANSFER_CONFIG.AUTO_PUBLISH;

// Flag para dry run (solo mostrar cambios sin ejecutar)
const DRY_RUN = process.argv.includes("--dry-run") || TRANSFER_CONFIG.DRY_RUN;

// Campos a transferir
const FIELD_IDS = FIELDS_TO_TRANSFER;

(async () => {
  try {
    console.log("🚀 =================================");
    console.log("🚀  CONTENTFUL TRANSFER TOOL");
    console.log("🚀 =================================");
    console.log(`🎯 Content Type: ${CONTENT_TYPE_ID}`);
    console.log(`🎯 Modo: ${OPERATION_MODE}`);
    console.log(`📰 Publicar automáticamente: ${AUTO_PUBLISH ? "Sí" : "No"}`);
    console.log(`🔍 Dry Run: ${DRY_RUN ? "Sí (solo mostrar cambios)" : "No"}`);
    console.log(
      `🔗 Crear referencias faltantes: ${
        TRANSFER_CONFIG.CREATE_MISSING_REFERENCES ? "Sí" : "No"
      }`
    );
    console.log(
      `📋 Campos a transferir: ${
        FIELD_IDS.length === 0 ? "TODOS (auto-detección)" : FIELD_IDS.length
      }`
    );

    if (TRANSFER_CONFIG.VERBOSE_LOGGING && FIELD_IDS.length > 0) {
      console.log(`📝 Lista de campos: ${FIELD_IDS.join(", ")}`);
    } else if (FIELD_IDS.length === 0) {
      console.log(
        `🔄 Se detectarán automáticamente todos los campos de cada entrada`
      );
    }

    if (SPECIFIC_ENTRY_ID) {
      console.log(`🎯 Entrada específica (ID): ${SPECIFIC_ENTRY_ID}`);
    }
    if (SPECIFIC_ENTRY_SLUG) {
      console.log(`🎯 Entrada específica (slug): ${SPECIFIC_ENTRY_SLUG}`);
    }
    if (!SPECIFIC_ENTRY_ID && !SPECIFIC_ENTRY_SLUG) {
      console.log(`📋 Transferir todas las entradas del content type`);
    }

    if (OPERATION_MODE === "same-space") {
      await transferBetweenEnvironments();
    } else if (OPERATION_MODE === "cross-space") {
      await transferBetweenSpaces();
    } else {
      throw new Error("Modo debe ser 'same-space' o 'cross-space'");
    }

    console.log("✅ Completado!");
  } catch (error) {
    console.error("❌ Error:", error.message);
    process.exit(1);
  }
})();

// Función simple para buscar asset por fileName en el espacio destino
async function findAssetByFileName(srcAssetId, dstEnvironment, srcEnvironment) {
  try {
    console.log(`🔍 Buscando asset ${srcAssetId} en espacio origen...`);
    const srcAsset = await srcEnvironment.getAsset(srcAssetId);
    const fileName =
      srcAsset.fields.file && Object.values(srcAsset.fields.file)[0]?.fileName;

    console.log(`📁 Archivo encontrado: ${fileName}`);

    if (fileName) {
      console.log(`🔍 Buscando archivo "${fileName}" en espacio destino...`);
      const dstAssets = await dstEnvironment.getAssets({
        "fields.file.fileName[match]": fileName,
        limit: 1,
      });

      if (dstAssets.items.length > 0) {
        console.log(
          `✅ Asset encontrado en destino: ${dstAssets.items[0].sys.id}`
        );
        return {
          sys: {
            type: "Link",
            linkType: "Asset",
            id: dstAssets.items[0].sys.id,
          },
        };
      } else {
        console.log(
          `⚠️ Asset "${fileName}" no existe en destino, transfiriendo...`
        );
        return await transferAsset(srcAsset, dstEnvironment);
      }
    }
  } catch (error) {
    console.log(`❌ Error buscando asset ${srcAssetId}:`, error.message);
  }
  return null;
}

// Función para copiar asset entre environments del mismo espacio
async function copyAssetBetweenEnvironments(
  assetId,
  dstEnvironment,
  srcEnvironment
) {
  try {
    console.log(`📋 Copiando asset ${assetId} entre environments...`);

    // Obtener el asset del environment origen
    const srcAsset = await srcEnvironment.getAsset(assetId);

    // Crear el asset en el environment destino con el mismo ID
    const dstAsset = await dstEnvironment.createAssetWithId(assetId, {
      fields: srcAsset.fields,
    });

    // Si el asset original estaba procesado, procesar el nuevo también
    if (srcAsset.fields.file) {
      try {
        await dstAsset.processForAllLocales();
      } catch (error) {
        if (error.message.includes("already been processed")) {
          console.log(`ℹ️ Asset ya estaba procesado: ${assetId}`);
        } else {
          throw error; // Re-lanzar si es otro tipo de error
        }
      }
    }

    // Si el asset original estaba publicado, publicar el nuevo también
    if (srcAsset.sys.publishedVersion) {
      await dstAsset.publish();
    }

    console.log(`✅ Asset copiado exitosamente: ${assetId}`);

    return {
      sys: {
        type: "Link",
        linkType: "Asset",
        id: assetId,
      },
    };
  } catch (error) {
    console.log(`❌ Error copiando asset ${assetId}:`, error.message);
    return null;
  }
}

// Función para copiar entry entre environments del mismo espacio
async function copyEntryBetweenEnvironments(
  entryId,
  dstEnvironment,
  srcEnvironment
) {
  try {
    console.log(`📋 Copiando entry ${entryId} entre environments...`);

    // Obtener la entry del environment origen
    const srcEntry = await srcEnvironment.getEntry(entryId);
    const contentTypeId = srcEntry.sys.contentType.sys.id;

    console.log(`📝 Entry tipo: ${contentTypeId}`);

    // Procesar los campos para manejar referencias anidadas
    const processedFields = {};

    for (const [fieldId, fieldData] of Object.entries(srcEntry.fields)) {
      console.log(`🔧 Procesando campo referenciado: ${fieldId}`);
      const processedField = {};

      for (const [locale, value] of Object.entries(fieldData)) {
        // Verificar si es una referencia y procesarla recursivamente
        if (
          value &&
          value.sys &&
          (value.sys.linkType === "Asset" || value.sys.linkType === "Entry")
        ) {
          const mappedRef = await handleReferenceField(
            value,
            dstEnvironment,
            srcEnvironment,
            false // same-space context
          );
          if (mappedRef) {
            processedField[locale] = mappedRef;
          } else {
            processedField[locale] = value; // Mantener original si no se puede mapear
          }
        }
        // Verificar si es array de referencias
        else if (Array.isArray(value)) {
          const processedArray = [];
          for (const item of value) {
            if (
              item &&
              item.sys &&
              (item.sys.linkType === "Asset" || item.sys.linkType === "Entry")
            ) {
              const mappedRef = await handleReferenceField(
                item,
                dstEnvironment,
                srcEnvironment,
                false
              );
              if (mappedRef) {
                processedArray.push(mappedRef);
              } else {
                processedArray.push(item); // Mantener original si no se puede mapear
              }
            } else {
              processedArray.push(item);
            }
          }
          processedField[locale] = processedArray;
        }
        // Verificar si es Rich Text con contenido embebido
        else if (
          value &&
          typeof value === "object" &&
          value.nodeType === "document" &&
          value.content
        ) {
          console.log(`📝 Rich Text en entry referenciada: ${fieldId}`);
          const processedRichText = await processRichTextField(
            value,
            dstEnvironment,
            srcEnvironment,
            false // same-space context
          );
          processedField[locale] = processedRichText;
        }
        // Campo normal
        else {
          processedField[locale] = value;
        }
      }

      if (Object.keys(processedField).length > 0) {
        processedFields[fieldId] = processedField;
      }
    }

    // Crear la entry en el environment destino con el mismo ID
    const dstEntry = await dstEnvironment.createEntryWithId(
      contentTypeId,
      entryId,
      {
        fields: processedFields,
      }
    );

    // Si la entry original estaba publicada, publicar la nueva también
    if (srcEntry.sys.publishedVersion) {
      await dstEntry.publish();
      console.log(`✅ Entry copiado y publicado: ${entryId}`);
    } else {
      console.log(`✅ Entry copiado (draft): ${entryId}`);
    }

    return {
      sys: {
        type: "Link",
        linkType: "Entry",
        id: entryId,
      },
    };
  } catch (error) {
    console.log(`❌ Error copiando entry ${entryId}:`, error.message);
    return null;
  }
}

// Función para encontrar Entry por slug o título en espacio destino
async function findEntryBySlug(srcEntryId, dstEnvironment, srcEnvironment) {
  try {
    console.log(`🔍 Buscando entry ${srcEntryId} en espacio origen...`);
    const srcEntry = await srcEnvironment.getEntry(srcEntryId);

    console.log(`📋 Content Type: ${srcEntry.sys.contentType.sys.id}`);

    // Intentar diferentes campos identificadores
    let searchField = null;
    let searchValue = null;

    // Primero intentar con slug
    if (srcEntry.fields.slug) {
      searchField = "slug";
      searchValue =
        srcEntry.fields.slug["es-CO"] ||
        srcEntry.fields.slug["es-VE"] ||
        Object.values(srcEntry.fields.slug)[0];
    }
    // Si no hay slug, intentar con title/titulo
    else if (srcEntry.fields.title) {
      searchField = "title";
      searchValue =
        srcEntry.fields.title["es-CO"] ||
        srcEntry.fields.title["es-VE"] ||
        Object.values(srcEntry.fields.title)[0];
    } else if (srcEntry.fields.titulo) {
      searchField = "titulo";
      searchValue =
        srcEntry.fields.titulo["es-CO"] ||
        srcEntry.fields.titulo["es-VE"] ||
        Object.values(srcEntry.fields.titulo)[0];
    }
    // Si no hay titulo, intentar con descripcionDeImagen
    else if (srcEntry.fields.descripcionDeImagen) {
      searchField = "descripcionDeImagen";
      searchValue =
        srcEntry.fields.descripcionDeImagen["es-CO"] ||
        srcEntry.fields.descripcionDeImagen["es-VE"] ||
        Object.values(srcEntry.fields.descripcionDeImagen)[0];
    }
    // Si no hay campos identificadores, intentar por ID directamente
    else {
      console.log(`� Buscando por ID directo en espacio destino...`);
      try {
        const dstEntry = await dstEnvironment.getEntry(srcEntryId);
        console.log(`✅ Entry encontrado por ID: ${dstEntry.sys.id}`);
        return {
          sys: {
            type: "Link",
            linkType: "Entry",
            id: dstEntry.sys.id,
          },
        };
      } catch {
        console.log(
          `⚠️ Entry ${srcEntryId} no existe con el mismo ID en destino`
        );
        return null;
      }
    }

    if (searchField && searchValue) {
      console.log(`📝 Buscando por ${searchField}: ${searchValue}`);

      // Buscar en destino
      console.log(
        `🔍 Buscando entry con ${searchField} "${searchValue}" en espacio destino...`
      );
      const dstEntries = await dstEnvironment.getEntries({
        content_type: srcEntry.sys.contentType.sys.id,
        [`fields.${searchField}[match]`]: searchValue,
        limit: 1,
      });

      if (dstEntries.items.length > 0) {
        console.log(
          `✅ Entry encontrado en destino: ${dstEntries.items[0].sys.id}`
        );
        return {
          sys: {
            type: "Link",
            linkType: "Entry",
            id: dstEntries.items[0].sys.id,
          },
        };
      } else {
        console.log(
          `⚠️ Entry con ${searchField} "${searchValue}" no existe en destino`
        );
        // Si no existe, intentar transferir la entrada completa
        console.log(`🔄 Transfiriendo entry completo al destino...`);
        return await transferEntry(srcEntry, dstEnvironment, srcEnvironment);
      }
    }
  } catch (error) {
    console.log(`❌ Error buscando entry ${srcEntryId}:`, error.message);
  }
  return null;
}

// Función para transferir/clonar un asset al espacio destino
async function transferAsset(srcAsset, dstEnvironment) {
  try {
    // Obtener información del archivo original
    const srcFile = Object.values(srcAsset.fields.file)[0];
    const fileName = srcFile.fileName;
    const contentType = srcFile.contentType;
    const url = srcFile.url;

    console.log(`📥 Descargando asset: ${fileName}`);

    // Descargar el archivo del CDN de Contentful
    const response = await fetch(`https:${url}`);
    if (!response.ok) {
      throw new Error(`Error descargando: ${response.statusText}`);
    }

    const fileBuffer = await response.arrayBuffer();

    console.log(`📤 Subiendo asset al espacio destino...`);

    // Crear upload primero
    const upload = await dstEnvironment.createUpload({
      file: fileBuffer,
    });

    // Crear el asset en el espacio destino
    const dstAsset = await dstEnvironment.createAsset({
      fields: {
        title:
          srcAsset.fields.title && LOCALE_CONFIG.ENABLE_LOCALE_MAPPING
            ? mapLocales(
                srcAsset.fields.title,
                CROSS_SPACE_CONFIG.LOCALE_MAPPING
              )
            : srcAsset.fields.title || {
                [LOCALE_CONFIG.TARGET_LOCALE]: fileName,
              },
        description:
          srcAsset.fields.description && LOCALE_CONFIG.ENABLE_LOCALE_MAPPING
            ? mapLocales(
                srcAsset.fields.description,
                CROSS_SPACE_CONFIG.LOCALE_MAPPING
              )
            : srcAsset.fields.description,
        file: LOCALE_CONFIG.ENABLE_LOCALE_MAPPING
          ? {
              [LOCALE_CONFIG.TARGET_LOCALE]: {
                fileName: fileName,
                contentType: contentType,
                uploadFrom: {
                  sys: {
                    type: "Link",
                    linkType: "Upload",
                    id: upload.sys.id,
                  },
                },
              },
            }
          : {
              [LOCALE_CONFIG.SOURCE_LOCALE]: {
                fileName: fileName,
                contentType: contentType,
                uploadFrom: {
                  sys: {
                    type: "Link",
                    linkType: "Upload",
                    id: upload.sys.id,
                  },
                },
              },
            },
      },
    });

    // Procesar el asset
    const processedAsset = await dstAsset.processForAllLocales();

    console.log(
      `✅ Asset transferido exitosamente: ${fileName} → ${processedAsset.sys.id}`
    );

    return {
      sys: {
        type: "Link",
        linkType: "Asset",
        id: processedAsset.sys.id,
      },
    };
  } catch (error) {
    console.log(`❌ Error transfiriendo asset:`, error.message);
    return null;
  }
}

// Función para transferir/clonar una entrada al espacio destino
async function transferEntry(srcEntry, dstEnvironment, srcEnvironment) {
  try {
    const contentTypeId = srcEntry.sys.contentType.sys.id;
    console.log(`📝 Creando entry de tipo: ${contentTypeId}`);
    console.log(
      `🔍 Entry origen tiene ${Object.keys(srcEntry.fields).length} campos`
    );

    // Mapear todos los campos de la entrada origen
    const mappedFields = {};

    for (const [fieldId, fieldData] of Object.entries(srcEntry.fields)) {
      try {
        console.log(`🔄 Procesando campo: ${fieldId}`);
        const mappedField = {};

        for (const [srcLocale, value] of Object.entries(fieldData)) {
          const dstLocale = LOCALE_CONFIG.ENABLE_LOCALE_MAPPING
            ? CROSS_SPACE_CONFIG.LOCALE_MAPPING[srcLocale] || srcLocale
            : srcLocale; // Mantener el mismo locale si no hay mapeo

          // Si el locale de destino está permitido (o si no hay mapeo, permitir todos)
          if (
            !LOCALE_CONFIG.ENABLE_LOCALE_MAPPING ||
            dstLocale === LOCALE_CONFIG.TARGET_LOCALE ||
            Object.values(CROSS_SPACE_CONFIG.LOCALE_MAPPING).includes(
              dstLocale
            ) ||
            LOCALE_CONFIG.FALLBACK_LOCALES.includes(dstLocale)
          ) {
            // Verificar si el valor es una referencia a Asset o Entry
            if (
              value &&
              value.sys &&
              (value.sys.linkType === "Asset" || value.sys.linkType === "Entry")
            ) {
              console.log(
                `🔍 Referencia ${value.sys.linkType} encontrada en ${fieldId}: ${value.sys.id}`
              );
              const mappedRef = await handleReferenceField(
                value,
                dstEnvironment,
                srcEnvironment,
                true // Siempre es cross-space cuando transferimos entry
              );
              if (mappedRef) {
                mappedField[dstLocale] = mappedRef;
              }
            }
            // Verificar si es un array de referencias
            else if (Array.isArray(value)) {
              console.log(
                `📋 Array encontrado en ${fieldId} con ${value.length} elementos`
              );
              const mappedArray = [];
              for (const item of value) {
                if (
                  item &&
                  item.sys &&
                  (item.sys.linkType === "Asset" ||
                    item.sys.linkType === "Entry")
                ) {
                  console.log(
                    `🔍 Referencia ${item.sys.linkType} en array: ${item.sys.id}`
                  );
                  const mappedRef = await handleReferenceField(
                    item,
                    dstEnvironment,
                    srcEnvironment,
                    true
                  );
                  if (mappedRef) mappedArray.push(mappedRef);
                } else {
                  mappedArray.push(item);
                }
              }
              if (mappedArray.length > 0) {
                mappedField[dstLocale] = mappedArray;
              }
            }
            // Verificar si es Rich Text con contenido embebido
            else if (
              value &&
              typeof value === "object" &&
              value.nodeType === "document" &&
              value.content
            ) {
              console.log(
                `📝 Rich Text detectado en ${fieldId}, procesando contenido embebido...`
              );
              const processedRichText = await processRichTextField(
                value,
                dstEnvironment,
                srcEnvironment,
                true // cross-space context
              );
              mappedField[dstLocale] = processedRichText;
            }
            // Campo normal (texto, número, etc.)
            else {
              mappedField[dstLocale] = value;
            }
          }
        }

        if (Object.keys(mappedField).length > 0) {
          mappedFields[fieldId] = mappedField;
          console.log(`✅ Campo ${fieldId} mapeado exitosamente`);
        } else {
          console.log(`⚠️ Campo ${fieldId} no se pudo mapear`);
        }
      } catch (error) {
        console.log(`⚠️ Error mapeando campo ${fieldId}:`, error.message);
      }
    }

    console.log(
      `📊 Creando entry con ${Object.keys(mappedFields).length} campos mapeados`
    );

    // Crear la nueva entrada en el destino
    const newEntry = await dstEnvironment.createEntry(contentTypeId, {
      fields: mappedFields,
    });

    console.log(
      `✅ Entry transferido exitosamente: ${srcEntry.sys.id} → ${newEntry.sys.id}`
    );

    return {
      sys: {
        type: "Link",
        linkType: "Entry",
        id: newEntry.sys.id,
      },
    };
  } catch (error) {
    console.log(`❌ Error transfiriendo entry:`, error.message);
    return null;
  }
}

// Función auxiliar para mapear locales en campos de asset
function mapLocales(field, localeMapping) {
  if (!field || typeof field !== "object") return field;

  const mapped = {};
  for (const [srcLocale, value] of Object.entries(field)) {
    // Solo mapear si existe el mapeo o es el locale de destino
    if (localeMapping[srcLocale]) {
      mapped[localeMapping[srcLocale]] = value;
    } else if (Object.values(localeMapping).includes(srcLocale)) {
      // Si el locale original ya es un locale de destino, mantenerlo
      mapped[srcLocale] = value;
    }
  }
  return mapped;
}

// Función para procesar Rich Text y transferir assets/entries embebidos
async function processRichTextField(
  richTextData,
  dstEnvironment,
  srcEnvironment,
  isCrossSpace
) {
  if (!richTextData || typeof richTextData !== "object") {
    return richTextData;
  }

  console.log(`📝 Procesando Rich Text con estructura compleja...`);

  // Función recursiva para procesar nodos del Rich Text
  async function processNode(node) {
    if (!node || typeof node !== "object") {
      return node;
    }

    console.log(`🔍 Procesando nodo tipo: ${node.nodeType || "desconocido"}`);

    // Detectar diferentes tipos de nodos embebidos en Rich Text
    const isEmbeddedAsset =
      node.nodeType === "embedded-asset-block" ||
      node.nodeType === "embedded-asset-inline";

    const isEmbeddedEntry =
      node.nodeType === "embedded-entry-block" ||
      node.nodeType === "embedded-entry-inline";

    const isAssetHyperlink = node.nodeType === "asset-hyperlink";

    const isEntryHyperlink = node.nodeType === "entry-hyperlink";

    // Si es cualquier tipo de nodo embebido con referencias
    if (
      (isEmbeddedAsset ||
        isEmbeddedEntry ||
        isAssetHyperlink ||
        isEntryHyperlink) &&
      node.data &&
      node.data.target &&
      node.data.target.sys
    ) {
      const target = node.data.target;
      const nodeTypeDesc = isEmbeddedAsset
        ? "Asset embebido"
        : isEmbeddedEntry
        ? "Entry embebida"
        : isAssetHyperlink
        ? "Asset hyperlink"
        : "Entry hyperlink";

      console.log(
        `🔗 ${nodeTypeDesc} encontrada: ${target.sys.linkType} ${target.sys.id}`
      );

      // Procesar la referencia embebida
      const mappedTarget = await handleReferenceField(
        target,
        dstEnvironment,
        srcEnvironment,
        isCrossSpace
      );

      if (mappedTarget) {
        console.log(
          `✅ ${nodeTypeDesc} mapeada: ${target.sys.id} → ${mappedTarget.sys.id}`
        );
        return {
          ...node,
          data: {
            ...node.data,
            target: mappedTarget,
          },
        };
      } else {
        console.log(`⚠️ No se pudo mapear ${nodeTypeDesc}: ${target.sys.id}`);

        if (TRANSFER_CONFIG.REMOVE_MISSING_REFERENCES) {
          console.log(
            `   🗑️ Eliminando referencia no encontrada del Rich Text`
          );
          // Retornar null para eliminar este nodo del contenido
          return null;
        } else {
          console.log(
            `   ℹ️ Manteniendo referencia original (puede causar problemas en destino)`
          );
          // Mantener la referencia original para evitar que falle la transferencia
          return node;
        }
      }
    }

    // Si el nodo tiene contenido hijo (array), procesarlo recursivamente
    if (Array.isArray(node.content)) {
      console.log(`📋 Procesando ${node.content.length} nodos hijo...`);
      const processedContent = [];
      for (const childNode of node.content) {
        const processedChild = await processNode(childNode);
        // Solo agregar el nodo si no es null (para referencias eliminadas)
        if (processedChild !== null) {
          processedContent.push(processedChild);
        }
      }
      return {
        ...node,
        content: processedContent,
      };
    }

    // Si es un nodo simple, retornarlo tal como está
    return node;
  }

  // Procesar el contenido principal del Rich Text
  if (Array.isArray(richTextData.content)) {
    const processedContent = [];
    for (const contentNode of richTextData.content) {
      const processedNode = await processNode(contentNode);
      // Solo agregar el nodo si no es null (para referencias eliminadas)
      if (processedNode !== null) {
        processedContent.push(processedNode);
      }
    }

    return {
      ...richTextData,
      content: processedContent,
    };
  }

  return richTextData;
}

// Función para detectar y manejar automáticamente campos de referencia
async function handleReferenceField(
  fieldValue,
  dstEnvironment,
  srcEnvironment,
  isCrossSpace
) {
  if (!fieldValue || !fieldValue.sys) return null;

  // Si es Asset, verificar si existe en destino
  if (fieldValue.sys.linkType === "Asset") {
    console.log(`🔍 Procesando Asset reference: ${fieldValue.sys.id}`);

    // Para transferencias entre environments, verificar si el asset existe en destino
    if (!isCrossSpace) {
      try {
        await dstEnvironment.getAsset(fieldValue.sys.id);
        console.log(
          `✅ Asset encontrado en environment destino: ${fieldValue.sys.id}`
        );
        return fieldValue; // El asset ya existe, usar la referencia original
      } catch (error) {
        console.log(
          `⚠️ Asset ${fieldValue.sys.id} no existe en environment destino, copiando...`
        );
        // El asset no existe en el environment destino, necesitamos copiarlo
        return await copyAssetBetweenEnvironments(
          fieldValue.sys.id,
          dstEnvironment,
          srcEnvironment
        );
      }
    } else {
      // Para transferencias entre espacios, usar la lógica existente
      const result = await findAssetByFileName(
        fieldValue.sys.id,
        dstEnvironment,
        srcEnvironment
      );
      if (result) {
        console.log(
          `✅ Asset mapeado: ${fieldValue.sys.id} → ${result.sys.id}`
        );
      } else {
        console.log(`❌ Asset NO encontrado: ${fieldValue.sys.id}`);
      }
      return result;
    }
  }

  // Si es Entry reference
  if (fieldValue.sys.linkType === "Entry") {
    console.log(`🔍 Procesando Entry reference: ${fieldValue.sys.id}`);

    if (!isCrossSpace) {
      // Para transferencias entre environments, verificar si la entry existe
      try {
        await dstEnvironment.getEntry(fieldValue.sys.id);
        console.log(
          `✅ Entry encontrado en environment destino: ${fieldValue.sys.id}`
        );
        return fieldValue; // La entry ya existe, usar la referencia original
      } catch (error) {
        console.log(
          `⚠️ Entry ${fieldValue.sys.id} no existe en environment destino`
        );

        // Si está habilitada la creación automática de referencias, crear la entry
        if (TRANSFER_CONFIG.CREATE_MISSING_REFERENCES) {
          console.log(
            `🔄 Creando entry faltante automáticamente: ${fieldValue.sys.id}`
          );
          return await copyEntryBetweenEnvironments(
            fieldValue.sys.id,
            dstEnvironment,
            srcEnvironment
          );
        } else {
          console.log(
            `   ℹ️ CREATE_MISSING_REFERENCES está deshabilitado, no se creará la entry`
          );
          return null; // No crear la referencia
        }
      }
    } else {
      // Para transferencias entre espacios, usar la lógica existente
      const result = await findEntryBySlug(
        fieldValue.sys.id,
        dstEnvironment,
        srcEnvironment
      );
      if (result) {
        console.log(
          `✅ Entry mapeado: ${fieldValue.sys.id} → ${result.sys.id}`
        );
      } else {
        console.log(`❌ Entry NO encontrado: ${fieldValue.sys.id}`);
      }
      return result;
    }
  }

  return fieldValue;
}

async function transferBetweenEnvironments() {
  const client = contentful.createClient({
    accessToken: SAME_SPACE_CONFIG.CMA_TOKEN,
  });
  const space = await client.getSpace(SAME_SPACE_CONFIG.SPACE_ID);
  const src = await space.getEnvironment(SAME_SPACE_CONFIG.SRC_ENV);
  const dst = await space.getEnvironment(SAME_SPACE_CONFIG.DST_ENV);

  console.log(`📦 ${SAME_SPACE_CONFIG.SRC_ENV} → ${SAME_SPACE_CONFIG.DST_ENV}`);
  await processEntries(src, dst, SAME_SPACE_CONFIG.DST_ENV, false);
}

async function transferBetweenSpaces() {
  const srcClient = contentful.createClient({
    accessToken: CROSS_SPACE_CONFIG.SRC_SPACE.CMA_TOKEN,
  });
  const srcSpace = await srcClient.getSpace(
    CROSS_SPACE_CONFIG.SRC_SPACE.SPACE_ID
  );
  const src = await srcSpace.getEnvironment(CROSS_SPACE_CONFIG.SRC_SPACE.ENV);

  const dstClient = contentful.createClient({
    accessToken: CROSS_SPACE_CONFIG.DST_SPACE.CMA_TOKEN,
  });
  const dstSpace = await dstClient.getSpace(
    CROSS_SPACE_CONFIG.DST_SPACE.SPACE_ID
  );
  const dst = await dstSpace.getEnvironment(CROSS_SPACE_CONFIG.DST_SPACE.ENV);

  console.log(
    `📦 ${CROSS_SPACE_CONFIG.SRC_SPACE.SPACE_ID} → ${CROSS_SPACE_CONFIG.DST_SPACE.SPACE_ID}`
  );

  if (LOCALE_CONFIG.ENABLE_LOCALE_MAPPING) {
    console.log(
      `🗺️ Mapeo de locales habilitado:`,
      CROSS_SPACE_CONFIG.LOCALE_MAPPING
    );
  } else {
    console.log(`🌐 Manteniendo locales originales (sin mapeo)`);
  }
  await processEntries(
    src,
    dst,
    `${CROSS_SPACE_CONFIG.DST_SPACE.SPACE_ID}/${CROSS_SPACE_CONFIG.DST_SPACE.ENV}`,
    true
  );
}

// Función común para procesar entries
async function processEntries(src, dst, dstLabel, isCrossSpace = false) {
  // Si se especifica una entrada específica, buscarla directamente
  if (SPECIFIC_ENTRY_ID || SPECIFIC_ENTRY_SLUG) {
    return await processSpecificEntry(src, dst, dstLabel, isCrossSpace);
  }

  // Procesar todas las entradas (comportamiento original)
  let skip = 0,
    pageSize = 100;

  while (true) {
    const res = await src.getEntries({
      content_type: CONTENT_TYPE_ID,
      limit: pageSize,
      skip,
    });

    if (!res.items.length) break;

    for (const srcEntry of res.items) {
      await processSingleEntry(srcEntry, src, dst, dstLabel, isCrossSpace);
    }
    skip += res.items.length;
  }
}

// Nueva función para procesar una entrada específica
async function processSpecificEntry(src, dst, dstLabel, isCrossSpace = false) {
  let srcEntry;

  try {
    if (SPECIFIC_ENTRY_ID) {
      // Buscar por ID directo
      console.log(`🔍 Buscando entrada por ID: ${SPECIFIC_ENTRY_ID}`);
      srcEntry = await src.getEntry(SPECIFIC_ENTRY_ID);
    } else if (SPECIFIC_ENTRY_SLUG) {
      // Buscar por slug
      console.log(`🔍 Buscando entrada por slug: ${SPECIFIC_ENTRY_SLUG}`);
      const res = await src.getEntries({
        content_type: CONTENT_TYPE_ID,
        "fields.slug[match]": SPECIFIC_ENTRY_SLUG,
        limit: 1,
      });

      if (res.items.length === 0) {
        throw new Error(
          `No se encontró entrada con slug: ${SPECIFIC_ENTRY_SLUG}`
        );
      }
      srcEntry = res.items[0];
    }

    console.log(`✅ Entrada encontrada: ${srcEntry.sys.id}`);
    await processSingleEntry(srcEntry, src, dst, dstLabel, isCrossSpace);
  } catch (error) {
    console.error(`❌ Error procesando entrada específica:`, error.message);
    throw error;
  }
}

// Función extraída para procesar una sola entrada
async function processSingleEntry(srcEntry, src, dst, dstLabel, isCrossSpace) {
  try {
    const id = srcEntry.sys.id;
    const slug = srcEntry.fields.slug
      ? srcEntry.fields.slug["es-CO"] || srcEntry.fields.slug["es-VE"]
      : null;
    let dstEntry;

    if (isCrossSpace && slug) {
      // Para transferencias entre espacios, buscar por slug
      try {
        const dstEntries = await dst.getEntries({
          content_type: CONTENT_TYPE_ID,
          "fields.slug[match]": slug,
          limit: 1,
        });

        if (dstEntries.items.length > 0) {
          dstEntry = dstEntries.items[0];
          console.log(`🔍 Encontrada entrada existente con slug: ${slug}`);
        } else {
          console.log(
            `⚠️ No se encontró entrada con slug: ${slug}, creando nueva...`
          );
          dstEntry = await dst.createEntry(CONTENT_TYPE_ID, {
            fields: {
              slug: { "es-VE": slug }, // Crear con el slug en el locale destino
            },
          });
        }
      } catch (error) {
        console.log(`❌ Error buscando por slug ${slug}:`, error.message);
        return; // Cambiar continue por return ya que estamos en una función
      }
    } else {
      // Para transferencias entre ambientes, usar ID original
      try {
        dstEntry = await dst.getEntry(id);
      } catch {
        console.log(`⚠️ Creando en ${dstLabel}: ${id}`);
        dstEntry = await dst.createEntryWithId(CONTENT_TYPE_ID, id, {
          fields: {},
        });
      }
    }

    // Copiar campos con manejo automático de referencias y mapeo de locales
    let copiedFields = 0;

    // Si FIELD_IDS está vacío, usar todos los campos de la entrada
    const fieldsToProcess =
      FIELD_IDS.length > 0 ? FIELD_IDS : Object.keys(srcEntry.fields);

    if (FIELD_IDS.length === 0) {
      console.log(
        `📋 FIELD_IDS vacío - transfiriendo TODOS los ${fieldsToProcess.length} campos automáticamente`
      );
      console.log(`📝 Campos detectados: ${fieldsToProcess.join(", ")}`);
    }

    for (const fid of fieldsToProcess) {
      if (srcEntry.fields[fid]) {
        console.log(`🔧 Procesando campo: ${fid}`);
        try {
          if (isCrossSpace && LOCALE_CONFIG.ENABLE_LOCALE_MAPPING) {
            // Transferencia entre espacios con mapeo de locales
            const mappedField = {};

            for (const [srcLocale, value] of Object.entries(
              srcEntry.fields[fid]
            )) {
              const dstLocale =
                CROSS_SPACE_CONFIG.LOCALE_MAPPING[srcLocale] || srcLocale;

              // Detectar si es una referencia y manejarla automáticamente
              if (
                value &&
                value.sys &&
                (value.sys.linkType === "Asset" ||
                  value.sys.linkType === "Entry")
              ) {
                const mappedRef = await handleReferenceField(
                  value,
                  dst,
                  src,
                  isCrossSpace
                );
                if (mappedRef) {
                  mappedField[dstLocale] = mappedRef;
                }
              } else if (Array.isArray(value)) {
                // Array de referencias
                const mappedArray = [];
                for (const item of value) {
                  if (
                    item &&
                    item.sys &&
                    (item.sys.linkType === "Asset" ||
                      item.sys.linkType === "Entry")
                  ) {
                    const mappedRef = await handleReferenceField(
                      item,
                      dst,
                      src,
                      isCrossSpace
                    );
                    if (mappedRef) mappedArray.push(mappedRef);
                  } else {
                    mappedArray.push(item);
                  }
                }
                if (mappedArray.length > 0) {
                  mappedField[dstLocale] = mappedArray;
                }
              }
              // Verificar si es Rich Text con contenido embebido
              else if (
                value &&
                typeof value === "object" &&
                value.nodeType === "document" &&
                value.content
              ) {
                console.log(
                  `📝 Rich Text detectado en ${fid}, procesando contenido embebido...`
                );
                const processedRichText = await processRichTextField(
                  value,
                  dst,
                  src,
                  isCrossSpace
                );
                mappedField[dstLocale] = processedRichText;
              } else {
                // Campo normal (texto, número, etc.)
                mappedField[dstLocale] = value;
              }
            }

            if (Object.keys(mappedField).length > 0) {
              dstEntry.fields[fid] = mappedField;
              copiedFields++;
            }
          } else {
            // Transferencia entre ambientes o sin mapeo de locales

            // Verificar si hay referencias que necesiten ser procesadas
            for (const [locale, value] of Object.entries(
              srcEntry.fields[fid]
            )) {
              if (
                value &&
                value.sys &&
                (value.sys.linkType === "Asset" ||
                  value.sys.linkType === "Entry")
              ) {
                const mappedRef = await handleReferenceField(
                  value,
                  dst,
                  src,
                  false
                );
                if (mappedRef) {
                  srcEntry.fields[fid][locale] = mappedRef;
                }
              } else if (Array.isArray(value)) {
                // Procesar arrays de referencias
                for (let i = 0; i < value.length; i++) {
                  const item = value[i];
                  if (
                    item &&
                    item.sys &&
                    (item.sys.linkType === "Asset" ||
                      item.sys.linkType === "Entry")
                  ) {
                    const mappedRef = await handleReferenceField(
                      item,
                      dst,
                      src,
                      false
                    );
                    if (mappedRef) {
                      value[i] = mappedRef;
                    }
                  }
                }
              }
              // Verificar si es Rich Text con contenido embebido
              else if (
                value &&
                typeof value === "object" &&
                value.nodeType === "document" &&
                value.content
              ) {
                console.log(
                  `📝 Rich Text detectado en ${fid}, procesando contenido embebido...`
                );
                const processedRichText = await processRichTextField(
                  value,
                  dst,
                  src,
                  false // same-space context
                );
                srcEntry.fields[fid][locale] = processedRichText;
              }
            }

            dstEntry.fields[fid] = srcEntry.fields[fid];
            copiedFields++;
          }
        } catch (error) {
          console.log(`❌ Error procesando campo ${fid}:`, error.message);
        }
      }
    }

    const updated = await dstEntry.update();

    // Publicar si el flag está activado y la entrada original estaba publicada
    const identifier = isCrossSpace && slug ? `${slug} (${id})` : id;
    if (AUTO_PUBLISH && srcEntry.sys.publishedVersion) {
      await updated.publish();
      console.log(`✅ ${identifier} (${copiedFields} campos, publicado)`);
    } else {
      console.log(`✅ ${identifier} (${copiedFields} campos)`);
    }
  } catch (e) {
    console.error(`❌ ${srcEntry.sys.id}: ${e.message}`);
  }
}
