# IA especializada en salmónidos · modelos

**Estado actual: pendiente de entrenamiento.** No existe todavía un modelo entrenado y validado con
fotos reales. Mientras `registro.json` no declare uno como `validado`, la app usa solo el *conteo
clásico* (procesamiento de imagen, sin IA) y lo dice en pantalla. Nunca se muestran detecciones
simuladas como si fueran de un modelo.

## Qué debe hacer el modelo

- Detectar **cada pez** (un punto por pez) en alevines, smolt y juveniles: sueltos, en grupos y encimados.
- **No contar** reflejos, sombras, burbujas, partículas ni manchas del fondo.
- Correr **en el teléfono, sin servidor ni internet** (ONNX con onnxruntime-web, licencia MIT),
  en un hilo aparte como el conteo clásico.

## Opciones evaluadas

| Enfoque | Ejemplos | Licencia | Comentario |
|---|---|---|---|
| Detector de cajas en tiempo real | **D-FINE**, **RT-DETR** | Apache-2.0 | Exportan a ONNX; D-FINE ya se usa en ContaVisión General. Buen candidato principal. |
| Detector de cajas | **RTMDet** (MMDetection), **YOLOX** | Apache-2.0 | Livianos y probados; alternativa si D-FINE pesa mucho en teléfonos de gama baja. |
| Detector de cajas | Ultralytics YOLOv8/YOLO11 | **AGPL-3.0** | Muy cómodos de entrenar, pero la AGPL obliga a publicar el código de la app o comprar licencia comercial. No se usa sin autorización. |
| Detección por puntos | P2PNet y similares | verificar en cada repositorio | Encaja con la anotación de un toque por pez y con peces encimados. Evaluar si el anterior no separa bien los grupos. |
| Mapa de densidad | CSRNet y similares | verificar | Cuenta bien en multitudes, pero no da un punto por pez para revisar y corregir. Solo como apoyo. |

**Recomendación inicial**: D-FINE o RT-DETR (Apache-2.0) entrenado con cajas pequeñas centradas en
cada punto anotado (la cabeza del pez), comparado contra un detector por puntos en el mismo conjunto
de prueba. Se elige el que tenga menor error de conteo en fotos **de lotes que no se usaron para
entrenar** y que corra en un teléfono Android de gama media en pocos segundos.

## De dónde salen los datos

Del banco de muestras de la propia app (`docs/salmonideos.md`): foto original intacta, puntos
automáticos, correcciones del operario y conteo real.

- Solo entran muestras **revisadas y verificadas** una por una (Fase 2). Una corrección guardada no
  pasa sola al entrenamiento.
- Los puntos marcados *No es pez* (reflejos, burbujas, manchas) sirven, tras revisión, como ejemplos
  negativos difíciles.
- La división entrenamiento / validación / prueba se hace **por lote o día**, y las fotos casi
  duplicadas quedan siempre en el mismo grupo, para que la prueba mida fotos realmente nuevas.
- Conviene cubrir varias etapas, densidades, bandejas, luces y teléfonos. Como orientación inicial,
  algunos cientos de fotos verificadas de varios lotes; la cantidad real se decide con las métricas.

## Cómo se registra un modelo

Archivo `registro.json`, lista `modelos`. Un modelo solo se usa si `estado` es `"validado"`:

```json
{
  "id": "salmonidos-dfine-s-v1",
  "tarea": "salmonidos",
  "nombre": "IA salmónidos",
  "version": "1.0.0",
  "arquitectura": "D-FINE S",
  "licencia": "Apache-2.0",
  "archivo": "salmonidos-dfine-s-v1.onnx",
  "sha256": "…",
  "entrada": 1024,
  "entrenamiento": { "fotos": 0, "lotes": [], "fecha": "AAAA-MM-DD" },
  "prueba": { "fotos": 0, "lotes": [], "error_medio_pct": null, "mae": null, "falsos_positivos": null, "falsos_negativos": null },
  "estado": "en-evaluacion"
}
```

Estados: `en-evaluacion` (no se usa en la app), `validado` (se usa), `retirado` (no se usa; queda
como registro). Para pasar a `validado` debe tener métricas en el conjunto de prueba y ser mejor que
el conteo clásico en esas mismas fotos.
