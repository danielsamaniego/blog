**Recuperé la pantalla de mi Jetour Dashing y conservé la unidad multimedia y su instalación de Android.** La pantalla quedaba negra y la cámara todavía alcanzaba a dar imagen por unos segundos. Descubrí que Android tenía problemas para leer el espacio donde guarda las aplicaciones y los ajustes. Hice un respaldo, reparé una copia y apliqué al carro solo los cambios necesarios.

Si tu Dashing hace algo parecido, empieza por comparar lo que ves con los síntomas y las primeras pruebas de abajo. Después explico cómo comprobé la falla con una PC con Windows y qué hice con la copia.

<nav class="article-contents" aria-label="En esta entrada">
  <strong>En esta entrada</strong>
  <ol>
    <li><a href="#sintomas">Qué le pasó a mi Dashing</a></li>
    <li><a href="#primeras-pruebas">Qué revisé antes de cambiar piezas</a></li>
    <li><a href="#otros-casos">Lo que encontré en otros Dashing</a></li>
    <li><a href="#diagnostico">Diagnóstico de solo lectura en Windows</a></li>
    <li><a href="#respaldo">Respaldo y reparación del clon</a></li>
    <li><a href="#resultado">Cómo comprobé el resultado</a></li>
    <li><a href="#alternativas">Qué habría probado si seguía en negro</a></li>
  </ol>
</nav>

<h2 id="sintomas">1. Qué le pasó a mi Dashing</h2>

Mi carro es un **Jetour Dashing MT II 1.5 manual, 2024, de Ecuador**, con pantalla central de 12,8 pulgadas. La falla apareció después de que se descargó la batería y lo arranqué con ayuda de otro carro. Ese fue el orden de los eventos. La causa de la corrupción quedó sin determinar.

- Con el contacto puesto, la pantalla quedaba negra con una luz de fondo tenue. La radio, los botones multimedia del volante y el aire acondicionado desde la pantalla dejaron de responder.
- Al encender el carro, tanto al poner reversa como al activar una direccional podía aparecer **video real de la cámara durante unos segundos**. Después del arranque aparente, incluso cerca de una hora más tarde, la primera activación todavía podía recuperar brevemente la imagen. Las siguientes quedaban en negro hasta el próximo ciclo de encendido. No llegué a confirmar si usar primero la reversa agotaba también la oportunidad de la direccional.
- Al reiniciar la multimedia vi **hasta tres destellos** de medio segundo a un segundo, como la estática de una televisión vieja. Después volvía a negro. Eran distintos de la imagen de la cámara.

Mi teoría era que la cámara podía mandar video a la pantalla por una ruta directa antes de que arrancara la interfaz de Android. En el momento en que esa ruta le cedía el control al sistema, Android no conseguía mostrar la vista y la pantalla se quedaba negra hasta reiniciar. Ese traspaso quedó sin comprobar en la unidad multimedia de mi Dashing. Android Automotive documenta que la cámara de reversa puede mostrar video antes de cargar la interfaz. En mi unidad sí quedaron registrados el error de F2FS y el fallo al montar `/data`. [Documentación de arranque de Android Automotive](https://source.android.com/docs/automotive/power/boot_time)

<h2 id="primeras-pruebas">2. Qué revisé antes de cambiar piezas</h2>

Los fusibles externos accesibles se revisaron y se reportaron sanos. Desconectar la batería cerca de una hora y reiniciar la multimedia con las luces de emergencia, el pedal de freno y ambos mandos del volante no resolvió la falla. Usé esa combinación como reinicio, sin restaurar los datos de fábrica. Si quieres probarla, consulta la indicación de tu versión en el [boletín de servicio de Jetour PIB-EL-2023-005, pág. 8](https://chats.chinamobil.ru/files/jetour-dashing/applicationpdf/PIB_EL_2023_005_%D0%A1%D0%B0%D0%BC%D0%BE%D0%BF%D1%80%D0%BE%D0%B8%D0%B7%D0%B2%D0%BE%D0%BB%D1%8C%D0%BD%D0%BE%D0%B5_%D0%B2%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5_%D1%80%D0%B5%D1%86%D0%B8%D1%80%D0%BA%D1%83%D0%BB%D1%8F%D1%86%D0%B8%D0%B8.pdf#page=8).

Si el diagnóstico confirma el mismo error del sistema de archivos F2FS al abrir `/data`, la recuperación sigue el mismo proceso en las variantes **CE y CF**. En mi caso recuperé el módulo original sin abrir la consola ni la caja multimedia.

Si llevas el carro a revisión, pide que el escáner lea la unidad multimedia, que puede aparecer como **IHU** o **FIHU**. En **Version Information** aparecen los datos que ayudan a identificarla. Pide el número de parte completo, la revisión de hardware, la compilación de Android y la versión del software de su microcontrolador (**MCU**). Si no hay comunicación, pide el error exacto y consulta el repuesto por VIN con el servicio. Si el panel y las cámaras están completamente apagados, pide comprobar fusibles, alimentación y masa de esa variante. [Posventa de Jetour Ecuador](https://www.jetourecuador.com/posventa)

<h2 id="otros-casos">3. Lo que encontré en otros Dashing</h2>

### Qué es un adaptador USB a TTL

Un **adaptador USB a TTL** suele ser una plaquita o un cable con un conector USB en un extremo y pines en el otro. Se usa en electrónica para que una computadora pueda comunicarse con una placa, por ejemplo, para leer sus mensajes de diagnóstico. Convierte los datos del USB en señales de comunicación serie (UART) que salen por el pin **TX** y entran por **RX**. «TTL» se refiere a los niveles de voltaje de esas señales.

El **CP2102** de Silicon Labs y el **FT232RL** de FTDI son chips que hacen esa conversión. El chip viene montado en el adaptador que se enchufa. [CP2102, Silicon Labs](https://www.silabs.com/interface/usb-bridges/classic/device.cp2102) · [FT232RL, FTDI](https://ftdichip.com/products/ft232rl/)

Me interesaron porque algunos dueños los habían usado para intentar recuperar el acceso a la unidad multimedia desde una PC. Sus relatos en Drive2 y Telegram coincidían con partes de mi caso. Algunos mensajes requieren acceso al grupo.

- **Oleg** reportó que recuperó un Dashing 1.5 manual de 2023 con la compilación 276 después de lograr comunicación con la unidad. En su variante mencionó dos puertos, USB y Video. Su relato dejó sin identificar el adaptador exacto y la causa original.
- **Maksim** reportó una recuperación después de que su unidad quedara bloqueada en *Phone Service*. La batería desconectada solo le reinició el reloj. Él venía de cambiar ajustes de Android y activar un patrón, un antecedente distinto al mío.
- **Adaptador con CP2102.** Otro dueño reportó que Windows reconocía el adaptador, pero el Dashing seguía sin aparecer.
- **Valera** reportó que la pantalla se iluminaba cerca de un segundo tras pasar corriente y volvía a apagarse. Dijo que la recuperó con el reinicio manual. [Reporte y confirmación de Valera](https://t.me/DasingAvto/93037/483498)
- Encontré dos casos con [cámara durante unos segundos](https://t.me/DasingAvto/30006/376623) o [imagen al poner la direccional](https://t.me/DasingAvto/30006/398557). En ambos quedó abierta la causa y no encontré confirmación de reparación.

En mi carro, conectar solo el cable de datos no bastó para que Windows detectara la multimedia. Windows reconoció el adaptador **CP2102** cuando lo probé directo en la PC. El Jetour siguió sin aparecer. Con el **FTDI USB-C**, Windows sí acabó detectando la unidad. Puse el selector del adaptador en **5 V** y lo conecté al **USB de datos (Multimedia)**, debajo del apoyabrazos central. Al lado está el USB de la cámara. Dejé libres los pines TTL. Esperé unos segundos, retiré el adaptador y conecté el cable de datos de la PC a **ese mismo puerto USB de datos**. Ese fue el ajuste que usé con mi adaptador. La inscripción del chip quedó sin verificar. Una reacción del equipo a la identidad USB del adaptador explicaría la diferencia con el CP2102. La regla interna quedó sin verificar. A partir de ahí pude usar **ADB**, la herramienta que permite a la PC comunicarse con Android y leer sus mensajes de arranque.

<h2 id="diagnostico">4. Diagnóstico de solo lectura en Windows</h2>

Había dos problemas que se veían iguales desde el cliente ADB. Primero Windows tenía que detectar el Jetour por USB. Después el servidor ADB de Windows tenía que arrancar y poder usar el perfil local. En mi sesión restringida fallaba al crear `.android`. Pasar a un PowerShell normal del mismo usuario permitió iniciar el servidor. Usé el puerto 5038 en esa sesión. El valor predeterminado es 5037 y cambiarlo por sí solo no corrige permisos del perfil.

Con el carro estacionado y una conexión ADB habilitada y autorizada para tu unidad, instala las herramientas de Android. Compara lo que ve Windows antes y después de conectar el cable de datos. La interfaz multimedia debe distinguirse del adaptador y de otros periféricos USB. `unauthorized` indica que falta autorización. Con `offline` aún no tienes una sesión operativa. Con `device` puedes seguir con las lecturas. [Android Platform Tools](https://developer.android.com/tools/releases/platform-tools) · [ADB](https://developer.android.com/tools/adb) · [PnPUtil de Windows](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax)

```powershell
adb version
pnputil /enum-devices /connected /bus USB /ids /interfaces
adb devices -l

$unidad = 'SERIAL_ADB_DE_TU_JETOUR'
adb -s $unidad shell getprop ro.product.model
adb -s $unidad shell getprop ro.build.version.release
adb -s $unidad shell getprop ro.build.version.incremental
adb -s $unidad shell getprop sys.boot_completed
adb -s $unidad shell ps -A | Select-String 'zygote|system_server|surfaceflinger|vold'
adb -s $unidad shell cat /proc/mounts | Select-String ' /data '
adb -s $unidad shell readlink -f /dev/block/bootdevice/by-name/userdata
adb -s $unidad shell cat /vendor/etc/fstab.qcom | Select-String ' /data '
adb -s $unidad shell dmesg | Select-String 'SIT is corrupted|F2FS|ufs|I/O error'
```

Sustituye el marcador por el número de serie de la unidad que identificaste. Si hay un servidor local en otro puerto, usa `adb -P PUERTO` de forma consistente. La ubicación de `fstab` y el acceso al registro dependen del fabricante y de la versión. Si una lectura está restringida, incluye ese resultado al solicitar el registro de arranque al taller.

Al consultar la unidad multimedia por ADB, Android devolvió **X50** en el campo de modelo (`ro.product.model`). La unidad era **Tinnove/Wutong**, con **Qualcomm SA6155P, Android 9, compilación 254 y MCU `V 075.21.009`**. Después de casi 13 minutos, `sys.boot_completed` seguía vacío. `SurfaceFlinger` respondía, mientras que `zygote` y `system_server` no aparecían. `userdata` correspondía a `/dev/block/sda10` y estaba configurada como F2FS con `fileencryption=ice`. `/data` seguía sin montar. El registro contenía estas líneas:

```text
F2FS-fs (sda10): SIT is corrupted node# 53572 vs 53567
F2FS-fs (sda10): Failed to initialize F2FS segment manager
```

Una de las tablas de F2FS, la SIT, registra qué bloques de cada segmento siguen en uso. Los metadatos y sus contadores eran inconsistentes, y el sistema se detenía al intentar montar el volumen. El comprobador de arranque corrió, pero el error reapareció. No vi errores de E/S ni reinicios UFS en el registro disponible, y tampoco obtuve una medida de desgaste del almacenamiento. El cifrado permaneció en su sitio durante la reparación. [Estructuras de F2FS](https://docs.kernel.org/filesystems/f2fs.html) · [Cifrado por archivos en Android](https://source.android.com/docs/security/features/encryption/file-based)

<h2 id="respaldo">5. Respaldo y reparación del clon</h2>

### Respaldo y copia de trabajo en Windows

Primero guardé en la PC una copia completa del espacio donde Android almacena las aplicaciones y los ajustes. La conservé como respaldo y usé una segunda copia para hacer las pruebas de reparación.

Con la consola instalada en el carro, la sesión autorizada de ADB me sirvió para leer el registro. Para hacer el respaldo, puse la unidad en **EDL**, un modo de servicio de Qualcomm que permite leer su memoria por USB. En Windows usé el programa **QDL 2.9.1** y el controlador **Qualcomm QDLoader 9008**. Usé un cargador de servicio Firehose DDR que la unidad aceptó y que venía en el kit 276. Los manifiestos del kit completo incluían escrituras sobre `userdata`, así que la intervención se limitó a la lectura y luego a la corrección de esa partición. La compilación 276 quedó sin instalar. [QDL 2.9.1, Qualcomm](https://github.com/qualcomm/qdl/releases/tag/v2.9.1)

Consulté la **tabla de particiones (GPT)**, que indica dónde empieza y cuánto ocupa cada zona del almacenamiento. En mi unidad, la zona de datos (`userdata`) estaba en la memoria UFS y se leía en bloques de **4.096 bytes**. El respaldo pesó **39.713.714.176 bytes (39,71 GB)**. En Windows comprobé ese tamaño y guardé el SHA-256, una huella digital del archivo que permite verificar si una copia conserva el mismo contenido. [Estructuras GPT en la implementación UEFI de TianoCore](https://github.com/tianocore/edk2/blob/master/MdePkg/Include/Uefi/UefiGpt.h)

Para seguir el procedimiento en una sola PC con Windows, guarda la captura GPT, el respaldo y las herramientas en `C:\Jetour`. Reserva espacio para el archivo original, una copia completa y Docker. En mi caso, las dos imágenes sumarían casi 80 GB. Conserva el original y verifica el SHA-256 de la copia antes de repararla. El [manual en Markdown](#descargar-manual) trae los comandos de PowerShell.

### Simula, repara y verifica la copia

La primera simulación asumía sectores de 512 bytes. La GPT y ambos superbloques de mi imagen indicaban **4.096 bytes**. Con la copia en un dispositivo *loop* de ese tamaño, la simulación reprodujo las inconsistencias de la SIT y del conteo de segmentos libres. Usa el tamaño de sector confirmado para tu propia unidad. [Manual de losetup](https://github.com/util-linux/util-linux/blob/master/sys-utils/losetup.8.adoc)

En Windows, activa **WSL 2** en Docker Desktop y usa contenedores Linux. Descarga el <a href="/recursos/jetour-dashing/Dockerfile.txt" download>Dockerfile</a> y el <a href="/recursos/jetour-dashing/f2fs-clon.sh" download>script de comprobación F2FS</a>. El manual muestra cómo ejecutar la simulación, la reparación y la segunda comprobación desde PowerShell. Una distribución en WSL 2 también sirve si admite dispositivos *loop* con la geometría de tu imagen y tiene `f2fs-tools`. [Docker Desktop con WSL 2](https://docs.docker.com/desktop/features/wsl/)

En mi caso la pasada de reparación corrigió inconsistencias y terminó con código 1. La segunda comprobación terminó con código 0. Linux pudo montar F2FS en **solo lectura** con `ro,norecovery`. Eso comprobó la estructura del sistema de archivos en el clon. Seguía pendiente comprobar el arranque con el kernel y el cifrado del carro.

Al comparar la copia reparada con el original encontré **22 bloques de 4 KiB en 14 rangos**, o **88 KiB de cambios crudos**. El ZIP de trabajo quedó en unos **23 KB**. Luego apliqué esos cambios a una segunda copia y comprobé que reconstruían la imagen reparada. Si sigues el procedimiento en otra unidad, lee su GPT, crea su propio respaldo y calcula los cambios a partir de ese archivo.

Con <a href="/recursos/jetour-dashing/jetour_delta.py" download>jetour_delta.py</a>, usa `gpt` para comprobar los CRC de la captura GPT de tu unidad y ver la geometría de `userdata`. Después usa `crear` con esa GPT, el respaldo original y la copia reparada para guardar un ZIP nuevo. Pasa los mismos archivos a `verificar` para cotejar los rangos y su SHA-256. El script trabaja con archivos locales. Los comandos están juntos en el <a id="descargar-manual" href="/recursos/jetour-dashing/README.md" download="jetour-dashing-recuperacion.md">manual de diagnóstico y recuperación en Markdown</a>.

El <a href="/recursos/jetour-dashing/manual-tecnico-completo.md" download>manual técnico completo en Markdown (español)</a> amplía las lecturas de diagnóstico, la geometría F2FS y los recursos que investigué.

<h2 id="resultado">6. Cómo comprobé el resultado</h2>

Para la verificación final, QDL en Windows releyó los rangos del módulo y comprobó que coincidían con el respaldo original. Se escribieron **21 sectores primero y el bloque de la cabecera al final**. Antes de salir de EDL se volvieron a leer los 22 y se verificaron sus SHA-256 contra los bloques de la copia reparada.

Esperé **45 segundos** y ADB no reapareció. La confirmación la tuve en el carro, al ver que la pantalla había vuelto. Conservé el módulo original, la compilación **254** y la **MCU `V 075.21.009`**. Quedó pendiente un inventario posterior de cada app, ajuste y licencia, y una prueba individual documentada de cada cámara y control.

Si recuperas la pantalla, prueba con el carro estacionado el arranque tras un nuevo ciclo de encendido, la cámara de reversa y las direccionales donde apliquen, el táctil, el audio, los mandos del volante y el aire acondicionado. Anota la compilación y la MCU que muestra el equipo. Si vuelve la falla, guarda el nuevo registro de arranque para compararlo con el anterior.

<h2 id="alternativas">7. Qué habría probado si seguía en negro</h2>

1. **Restaurar los datos desde el recovery original.** Primero habría confirmado qué particiones borraba y si tenía una opción de restablecimiento compatible con mi unidad. Habría hecho ese paso después de valorar la pérdida de datos, ajustes y claves. Un respaldo crudo por sí solo no garantiza que esos datos sigan accesibles tras cambiar las claves. [Recovery en dispositivos Android A/B](https://source.android.com/docs/core/architecture/partitions/ramdisk-partitions)
2. **Buscar una reinstalación de la compilación 254 exacta.** Le habría pedido a Jetour un procedimiento verificable para mi número de parte, revisión y MCU. Los kits comunitarios 276 y 279 son de otras compilaciones. Habría dejado una reinstalación completa como último recurso, con el paquete y su alcance confirmados para mi unidad.
3. **Volver al diagnóstico eléctrico y de hardware.** Con la pantalla totalmente apagada y la unidad sin comunicación, habría empezado por alimentación, masa y conectores. Si regresaban los errores de montaje acompañados de errores de E/S o reinicios de UFS, habría pedido un diagnóstico de almacenamiento. Si Android completaba el arranque pero la pantalla seguía negra, una sesión ADB autorizada y una comprobación de video con [scrcpy](https://github.com/Genymobile/scrcpy) podían ayudar a acotar la falla.
4. **Cambiar la IHU.** Habría confirmado primero la etiqueta física, el código de configuración y el emparejamiento requerido para el repuesto.
