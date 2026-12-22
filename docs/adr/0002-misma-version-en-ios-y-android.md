# Misma versión en iOS y Android a partir de 2.7.0

La versión publicada en App Store llegó a 2.6 mientras `app.json` y Android seguían en 1.3.x, porque el número de iOS se había subido fuera del repo. Desde 2.7.0 las dos plataformas salen con la misma versión y `app.json` es la única fuente de ese número, para que soporte y la etiqueta `app_version` de Clarity vean el mismo número para el mismo código. Por eso Android salta de 1.3.0 a 2.7.0: Play solo exige que suba el `versionCode`, no el nombre de la versión.
