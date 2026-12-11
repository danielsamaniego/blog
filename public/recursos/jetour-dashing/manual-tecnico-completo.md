# Jetour Dashing con pantalla negra — diagnóstico y reparación de `userdata` sin reinstalar Android

Manual de campo y relato de recuperación de un **Jetour Dashing MT II 1.5 manual, año 2024, de Ecuador**, con pantalla central de 12,8 pulgadas. Caso resuelto el **10 de diciembre de 2026**. La recuperación se hizo por el puerto USB de datos bajo el apoyabrazos central, con la unidad multimedia original instalada.

La pantalla quedaba negra con una luz de fondo tenue. La cámara todavía daba video durante unos segundos, pero la interfaz, el audio y los controles del aire no respondían. Desde una PC con Windows volví a comunicarme con la unidad y descubrí que Android no podía leer el espacio donde guarda las aplicaciones y ajustes. Respaldé ese espacio, reparé una copia y apliqué los cambios al carro.

El diagnóstico técnico empezaba por recuperar **ADB**, la herramienta que permite a la PC comunicarse con Android y leer los mensajes del arranque. Android 9 compilación **254** no podía montar `/data` porque su sistema de archivos **F2FS** tenía inconsistencias. Después de respaldar la partición completa, reparamos un clon en Linux. En el vehículo solo se cambiaron **22 sectores de 4.096 bytes**, dentro de `userdata`. Los 22 pasaron la lectura de verificación y, tras el reinicio, confirmé que la falla estaba solucionada.

El manual incluye comandos de diagnóstico y ejemplos de QDL. **Los LBA, el cargador y el delta de este caso pertenecen a esta unidad.** Para otro carro, comprueba su identidad y GPT, crea su propio respaldo y deriva de él sus propios bloques reparados.

Para seguir los pasos en una sola PC con Windows, crea la carpeta `C:\Jetour` y su subcarpeta `herramientas`. Descarga [Dockerfile.txt](./Dockerfile.txt), [f2fs-clon.sh](./f2fs-clon.sh) y [jetour_delta.py](./jetour_delta.py) en esa subcarpeta. Renombra `Dockerfile.txt` a `Dockerfile` y abre PowerShell en `C:\Jetour`. Instala [Python 3.10 o posterior para Windows](https://www.python.org/downloads/windows/) para verificar la GPT y comparar las imágenes. La sección 9 explica cuándo instalar Docker Desktop con WSL 2.

## Índice

1. [Síntomas y circunstancias](#1-síntomas-y-circunstancias)
2. [Qué confirmar antes de abrir o comprar un módulo](#2-qué-confirmar-antes-de-abrir-o-comprar-un-módulo)
3. [Qué aportaron los casos de otros propietarios](#3-qué-aportaron-los-casos-de-otros-propietarios)
4. [Adaptadores, cables y conexión que funcionó](#4-adaptadores-cables-y-conexión-que-funcionó)
5. [Diagnóstico por USB y ADB en Windows](#5-diagnóstico-por-usb-y-adb-en-windows)
6. [Identificación de la unidad y diagnóstico de F2FS](#6-identificación-de-la-unidad-y-diagnóstico-de-f2fs)
7. [Preparar EDL, QDL y el cargador](#7-preparar-edl-qdl-y-el-cargador)
8. [Leer la GPT y respaldar userdata](#8-leer-la-gpt-y-respaldar-userdata)
9. [Preparar Linux en la misma PC con Windows](#9-preparar-linux-en-la-misma-pc-con-windows)
10. [Reparación del clon y generación del delta](#10-reparación-del-clon-y-generación-del-delta)
11. [Validar y aplicar únicamente los sectores modificados](#11-validar-y-aplicar-únicamente-los-sectores-modificados)
12. [Confirmar el arranque y evaluar una recaída](#12-confirmar-el-arranque-y-evaluar-una-recaída)
13. [Alternativas, archivos y referencias](#13-alternativas-archivos-y-referencias)

## 1. Síntomas y circunstancias

La falla apareció después de que se descargó la batería y se arrancó el carro con ayuda de otro vehículo. Esa es la secuencia observada. La causa concreta del daño en F2FS y el estado físico de la UFS en ese momento quedaron sin determinar.

- Con el contacto puesto, la pantalla central quedaba negra con retroiluminación tenue. Tampoco respondían la radio, los mandos del volante que controlan la multimedia ni los controles del aire acondicionado en pantalla.
- Al encender el carro, **tanto la reversa como la direccional podían mostrar video real de la cámara durante unos segundos**. Luego la pantalla volvía a negro.
- Con la pantalla ya negra, **la primera activación de una direccional después del arranque aparente podía mostrar video unos segundos**, incluso si había pasado cerca de una hora. Las siguientes activaciones en ese ciclo de encendido dejaban de mostrar imagen. También observé imagen breve con la primera reversa. Quedó sin comprobar si usar uno de esos dos disparadores agotaba la oportunidad del otro.
- Después del reinicio manual de la multimedia observé **hasta tres destellos** que parecían estática de una televisión antigua. Duraban entre medio segundo y un segundo. El número variaba y, al final, la pantalla quedaba negra. El destello era distinto del video de la cámara. Su presencia indicaba una reacción al reinicio. No se determinó si cada destello correspondía a un reinicio, a un cambio en la señal de video o a otra transición interna.
- Los fusibles accesibles se habían revisado y se reportaron sanos. Desconectar la batería durante aproximadamente una hora y repetir el reinicio manual no resolvió la falla. La combinación usada fue contacto, luces de emergencia, pedal de freno y ambas ruedas o mandos del volante sostenidos durante alrededor de 15 segundos. Es un **reinicio de la multimedia**, distinto de restaurar datos de fábrica. El boletín PIB-EL-2023-005 documenta la misma combinación en la página 8. Consulta primero las instrucciones de tu versión. [Relato de la combinación en el grupo Dashing](https://www.chinamobil.ru/chery/jetour/dasheng/?chat=jetour-dashing&msg=82878&topic=30006&view=chats)
- El taller informó que había intentado reinstalar con diferentes métodos, mencionó un escáner y otro equipo y no logró recuperar la unidad. Se vio una lectura general de Launch SmartLink aparentemente satisfactoria. Quedó sin evidencia si se consultó directamente la IHU, qué programador se usó, qué archivos se escribieron o qué errores devolvió la herramienta.

### Cómo interpreté la cámara

Mi teoría era que la cámara podía enviar video directamente al panel por una ruta que funcionaba antes de que se iniciara la interfaz de Android. Cuando llegaba el momento de cederle el control al sistema, Android podía fallar al mostrar la vista y dejar la pantalla negra hasta el siguiente reinicio. Pensé que ese mismo traspaso podía explicar por qué la primera direccional mostraba video un momento incluso una hora después de encender el carro.

Android Automotive describe arquitecturas que pueden mostrar reversa antes de que cargue la interfaz. El manual del Dashing también documenta la activación por reversa y direccionales en determinadas condiciones. El recorrido de video en la unidad multimedia de mi Dashing y ese posible traspaso quedaron sin verificar. El registro sí confirmó que la corrupción de F2FS dejaba `/data` sin montar. [Android Automotive: cámara de reversa durante el arranque](https://source.android.com/docs/automotive/power/boot_time) · [Manual del Dashing](https://jetour-ru.com/media-link/dashing-manual#page=202)

## 2. Qué confirmar antes de abrir o comprar un módulo

El nombre **IHU** se usa para la unidad multimedia principal. Según la versión del escáner y el manual puede aparecer como **IHU**, **FIHU**, `Audio Head Unit` o una denominación equivalente. Una pantalla, la caja multimedia, su MCU y los sistemas de cámaras pueden tener números distintos.

Solicita una foto o lectura de estos campos en `IHU/FIHU → Version Information` y, cuando esté disponible, del código de configuración en `Read Data Stream`. Si el módulo no responde, pide el error de comunicación exacto y una identificación de repuesto por VIN. El VIN se puede facilitar al servicio que haga la consulta. Omitirlo de publicaciones públicas evita exponer un identificador del carro. [Manual de activación y emparejamiento de módulos Jetour, secciones IHU/FIHU](https://www.scribd.com/document/925364151/Instruction-manual-for-JETOUR-modules-activation-and-matching-2-2)

| Campo | Uso |
| --- | --- |
| Número de parte de la caja y sufijo completo | Comparar referencias para repuesto. |
| Revisión de hardware | Distinguir placas y mercados dentro de una misma familia. |
| `System Version`, identificador de compilación, incremental y mercado | Identificar el software instalado. `Android 9` por sí solo resulta insuficiente. |
| Versión MCU | Identificar el software del controlador que coordina funciones de la unidad. La MCU y la versión principal de Android son campos diferentes. |
| Versión del controlador de pantalla, cuando se muestre | Información adicional para diagnosticar o emparejar el panel. |
| Comunicación de diagnóstico, versión de hardware/software y códigos de falla | Entender si el escáner habló con la IHU y en qué estado. Una lectura general del carro puede omitir ese módulo. |
| VIN y código de configuración | Comprobar compatibilidad y requisitos de emparejamiento con el fabricante o taller autorizado. |

Si se confirma el mismo fallo de F2FS al montar `/data`, las variantes **CE y CF** siguen el mismo proceso de recuperación. El módulo original se conservó. Un boletín de Jetour sí muestra una variante Tinnove con Android 9 y Qualcomm SA6155P. Incluye como ejemplo una cadena de sistema completa, `JETOUR DASHING-QC6155-MB-3.0R-QR-V00000270`, y muestra la actualización MCU como otra operación. Ese ejemplo no es la compilación 254 del carro de este manual. [Boletín Jetour PIB-EL-2023-005](https://chats.chinamobil.ru/files/jetour-dashing/applicationpdf/PIB_EL_2023_005_%D0%A1%D0%B0%D0%BC%D0%BE%D0%BF%D1%80%D0%BE%D0%B8%D0%B7%D0%B2%D0%BE%D0%BB%D1%8C%D0%BD%D0%BE%D0%B5_%D0%B2%D0%BA%D0%BB%D1%8E%D1%87%D0%B5%D0%BD%D0%B8%D0%B5_%D1%80%D0%B5%D1%86%D0%B8%D1%80%D0%BA%D1%83%D0%BB%D1%8F%D1%86%D0%B8%D0%B8.pdf#page=5)

### Comprobaciones eléctricas consideradas

En caso de pantalla y cámaras completamente muertas, revisa fusibles según la leyenda de tu vehículo, alimentación y masa de la IHU y conectores según el diagrama de la variante. Una medición de voltaje DC usa las puntas en `COM` y `VΩ`. La comprobación de continuidad de un fusible se hace con el fusible retirado y sin tensión. Si se llega al conector de la IHU, identifica primero los pines correctos. Con el módulo conectado, compara la alimentación y la caída de tensión en masa durante el arranque y al desaparecer la imagen. No deduzcas pines por color o por una foto de un módulo distinto.

Se investigó si podía existir un fusible interno o avería de placa. No encontré un caso verificado de un Dashing recuperado cambiando ese fusible. Tampoco hay en mi caso una medición en el conector de la IHU que descarte cada falla de alimentación. La reparación se hizo **sin quitar la consola, sacar la pantalla, abrir la caja metálica ni puentear contactos de la PCB**. La extracción quedó como opción para un equipo que no comunica por vías externas, con el manual correcto y el inventario de fijaciones, conectores y posibles zonas SRS.

## 3. Qué aportaron los casos de otros propietarios

Son testimonios y guías comunitarias. Sirven para orientar las pruebas, no para elegir una imagen de firmware por semejanza de síntomas. Telegram y Drive2 pueden exigir iniciar sesión o limitar la vista pública. Donde faltó acceso al original se conserva el resultado como antecedente, con esa limitación.

### Qué es un adaptador USB a TTL

Un **adaptador USB a TTL** suele ser una plaquita o un cable con un conector USB en un extremo y pines en el otro. Se usa en electrónica para que una computadora pueda comunicarse con una placa, por ejemplo, para leer sus mensajes de diagnóstico. Convierte los datos del USB en señales de comunicación serie (UART) que salen por el pin **TX** y entran por **RX**. «TTL» se refiere a los niveles de voltaje de esas señales.

El **CP2102** de Silicon Labs y el **FT232RL** de FTDI son chips que hacen esa conversión. El chip viene montado en el adaptador que se enchufa. [CP2102, Silicon Labs](https://www.silabs.com/interface/usb-bridges/classic/device.cp2102) · [FT232RL, FTDI](https://ftdichip.com/products/ft232rl/)

| Caso | Observación y desenlace reportados | Alcance |
| --- | --- | --- |
| **Oleg, Dashing 1.5 MT 2023** | Conectó un USB–TTL en `USB` y la laptop en `Video`. Windows mostró `Google Nexus ADB Interface`. Reportó que la unidad volvió a funcionar después de recuperar con 276. | Confirma un caso de acceso por consola en un 1.5 manual. Su relato inicial deja sin identificar el chip usado y la causa del bloqueo. [Drive2](https://www.drive2.ru/l/693553244177182220/) · [Seguimiento en Telegram](https://t.me/DasingAvto/197327/217757) |
| **Maksim, bloqueo en Phone Service** | Relató que la unidad quedó atascada tras cambiar ajustes de Android y configurar un patrón. Desconectar la batería durante unas dos horas solo reinició el reloj. Después compró un USB–TTL, siguió la guía y dijo que recuperó la unidad. | Otro rescate reportado, con un desencadenante distinto. El chip y el comportamiento de la cámara quedaron sin especificar. [Telegram](https://t.me/DasingAvto/30006/514469) |
| **FT232RL en otro Dashing** | Un propietario reportó que consiguió ADB con ese adaptador. La guía también menciona la variante FT232BL. | Acceso ADB reportado. El enlace no establece por sí mismo qué reparación hizo ni qué chip usó Oleg. [Telegram](https://t.me/DasingAvto/30006/516320) |
| **CP2102 en otro Dashing 1.5** | Windows reconocía el adaptador, pero el carro no aparecía al probar el puerto del apoyabrazos. | Intento sin acceso al Dashing y con chip identificado. Algunas recomendaciones del hilo cambian el puerto o el adaptador. [Intento](https://www.drive2.ru/l/693553244177182220/#a700680003670512960) · [Chip](https://www.drive2.ru/l/693553244177182220/#a700681652937951128) · [Discusión de puertos](https://t.me/DasingAvto/30006/280421) |
| **Dashing 1.5, tablero activo** | Pantalla central apagada y cámaras con imagen durante unos segundos. El propietario dijo que no podía encender nada desde la unidad. | Síntomas cercanos. Reparación, compilación y causa sin confirmar. [Telegram](https://t.me/DasingAvto/30006/376623) |
| **Dashing con imagen al poner direccional** | Pantalla central negra que volvía a mostrar temporalmente las cámaras al girar. | En la comparación previa también se registró un relato de imagen durante unos 20 segundos, con la calefacción inoperante y sin mejora tras reiniciar o desconectar la batería. El relato no describe que solo ocurra una vez por ciclo. Tampoco confirma la reparación. [Telegram](https://t.me/DasingAvto/30006/398557) |
| **Valera, después de pasar corriente** | La pantalla se iluminaba cerca de un segundo y volvía a apagarse. Reportó éxito con el reinicio manual, aunque no inmediatamente. | Su mensaje no permite saber cuántos intentos hizo. No describe video breve de cámara. [Consulta](https://t.me/DasingAvto/93037/483466) · [Confirmación](https://t.me/DasingAvto/93037/483498) |
| **Pantalla negra y concesionario** | Encontré un reporte de recuperación tras una actualización y otros hilos de pantalla central apagada. | Sin evidencia de que la actualización corresponda a mi variante ni de la misma falla de F2FS. [Discusión de propietarios](https://jetour-club.ru/threads/%D0%9F%D0%BE%D0%B3%D0%B0%D1%81-%D1%8D%D0%BA%D1%80%D0%B0%D0%BD-%D0%93%D0%A3.342/) |
| **Destellos, rayas y parpadeos** | Un reporte de parpadeo persistió tras actualizar. Un resumen de otra avería distingue una intervención de software y otro episodio con rayas que llevó a cambiar la pantalla. | Coincidencias parciales. Ninguno combina mi secuencia de destellos, el patrón de cámara y una reparación documentada. El original de uno de los episodios no fue accesible. [Reporte de parpadeo](https://www.12365auto.com/zlts/20261029/1812709.shtml) · [Resumen de incidentes](https://moykitaec.ru/jetour/dashing/problems/wireless-charging-head-unit-cameras-electronics/) |
| **Chery Omoda, otro vehículo** | Se reportó pantalla negra intermitente incluso después de cambiar unidad, pantalla y cable. | Comparación de síntomas, sin validez técnica para elegir piezas de este Dashing. [Reporte](https://m.12365auto.com/zlts/20240522/1182001.shtml) |

En algunas conversaciones se mencionaron cambios de laptop, una detección útil en Windows 10 tras ver un dispositivo desconocido en Windows 8 y otro intento que avanzó después de reiniciar la PC y cambiar de puerto USB. Esos relatos no acreditan que cambiar de PC resuelva un caso donde el vehículo nunca enumera. También se mencionó que Rasim llevó su caja a un taller que la abrió y la recuperó sin identificar la herramienta usada, y que el autor de la guía recuperó una unidad para el mercado chino sin publicar un procedimiento reproducible para ella. Son testimonios recopilados durante la búsqueda, con información insuficiente para ejecutar el mismo rescate. En todos esos relatos faltaba al menos uno de los detalles críticos, como diagnóstico inicial, chip del adaptador, método de escritura o revisión de hardware. En Facebook encontré comunidades del Dashing y de propietarios en Ecuador. La búsqueda dentro de los grupos requería sesión y no obtuve un caso con este patrón y un desenlace verificable.

El autor de LiveHacks documentó el modo `Device` y publicó el kit de rescate de Android 9. No encontré una explicación verificable de quién descubrió el disparador FTDI ni qué comprobación hace internamente el Jetour. [Guía de Denis en Drive2](https://www.drive2.ru/l/693352583305120775/) · [Canal LiveHacks Jetour Dashing](https://t.me/s/livehacks_jetour_dashing/122)

## 4. Adaptadores, cables y conexión que funcionó

### Qué probé y qué solo consideré

| Elemento | Resultado |
| --- | --- |
| Cable de datos de la PC al puerto `Multimedia`, sin FTDI | En dos PC y también en más de un puerto de la PC no apareció un dispositivo nuevo del Jetour. Era el mismo cable que funcionaba para instalar apps cuando podía activar el modo desde la pantalla. |
| Módulo **CP2102** directo a la PC | Windows agregó un dispositivo `10C4:EA60`. En esa lectura figuró como desconocido y con problema, sin COM confirmado. Sirvió para comprobar que el puerto de la PC detectaba un periférico USB. |
| Otro módulo **USB–TTL con CP2102** probado en el vehículo | Después de probarlo por USB y conectar el cable de datos a Windows, el Jetour no apareció por ADB. |
| Módulo **USB–TTL FTDI con entrada USB-C** | Puse el selector en **5 V**. Conecté el adaptador al USB de datos bajo el apoyabrazos central, junto al USB de la cámara, y lo retiré a los pocos segundos. Luego conecté el cable de la PC en **ese mismo USB de datos**. Windows detectó el Jetour. El módulo era del tipo FT232RL que buscábamos en Ecuador. La inscripción del chip quedó sin verificar. |
| **FT232BL** | Mencionado en la guía y en reportes de propietarios. No lo comprobé por separado. |
| Cable USB-A macho ↔ USB-A macho | La conexión de datos al carro usó la familia física A↔A en el puerto Multimedia. El cable que yo usaba antes para ADB se vendió como USB 3.0. También encontré un A↔A USB 2.0. El registro no separa una prueba de éxito por norma del cable, así que el caso no demuestra que USB 2.0 o USB 3.0 sea un requisito. |
| FT232 desnudo SMD, Arduino Nano con FT232, cable programador, cable FTDI a RS-232 DB9, interfaz DMX512 XLR | Considerados durante la compra. Ninguno tiene un resultado exitoso registrado en este caso. |

Para comprar, pide un **módulo USB a UART TTL con FT232RL**, con entrada USB para datos. Si tiene USB-C, usa un cable USB con líneas de datos entre ese módulo y el puerto de datos del carro. Los módulos USB–RS-232 con DB9 y los DMX/RS-485 incorporan otras interfaces eléctricas. El mismo nombre de chip en el anuncio no verifica cómo se presenta el producto terminado ante la IHU. Un chip SMD suelto necesita su circuito y conector para funcionar. Un Arduino Nano incorpora un microcontrolador además del puente. [Ficha del FT232R](https://ftdichip.com/document/usb-ic-data-sheets/) · [Ficha del CP2102](https://www.silabs.com/documents/public/data-sheets/CP2102-9.pdf)

### Referencias de compra que se consideraron

Consulté tiendas de electrónica de Riobamba y Ambato y opciones con envío dentro de Ecuador. Los enlaces siguientes ayudan a distinguir presentaciones, sin confirmar disponibilidad, revisión o voltaje de un lote concreto.

- [Módulo USB a TTL FT232 anunciado por Grupo Electrostore](https://www.grupoelectrostore.com/producto/modulo-ft232-convertidor-usb-a-ttl-serial/) y [cable programador USB–TTL anunciado por la misma tienda](https://www.grupoelectrostore.com/producto/cable-usb-ttl-a-ft232-cable-programador/). Son formatos distintos. Identifica el integrado y verifica si el conector USB del lado del puente es accesible para reproducir la conexión.
- [Arduino Nano con FT232 anunciado por Novatronic](https://novatronicec.com/index.php/product/arduino-nano-v3-0-ft232/). Fue una opción considerada. La placa incluye electrónica adicional y no se ensayó como disparador.
- [Cable USB–RS-232 que anuncia un FT232RL en Solutek](https://riobamba.solutekla.com/product/solutek/cables/usb_a_rs232_ftdi_ft232rl_chipset_1mt). La ficha lo identifica como RS-232 y muestra DB9. Un FT232RL interno no cambia la interfaz que vende el fabricante del cable.
- Un anuncio de **USB a DMX512 con ficha XLR de tres pines** mencionaba un FTDI y un puerto COM virtual. Era una interfaz de iluminación. El anuncio no acreditaba equivalencia como herramienta para el Dashing.
- Encontrar el **integrado FT232RL SMD** suelto tampoco resolvía la compra del módulo listo para conectar. El circuito, la entrada de datos USB y la configuración de la placa forman parte del adaptador.

### Conexión sin abrir la consola ni el módulo

Identifica el puerto de la consola que haya servido para transferencia de datos o ADB en tu unidad. En mi Dashing usé el puerto de datos `Multimedia` para las dos conexiones, una después de la otra. Algunos relatos de otras variantes describen dos puertos, `USB` y `Video`. En mi caso la secuencia comprobada fue con **un solo puerto del carro**. Un puerto pensado para carga puede ser diferente aunque la ficha entre.

```text
Primera conexión breve, con el cable a la PC retirado
    Jetour [USB de datos bajo el apoyabrazos]  ← cable USB →  [módulo FTDI]
                                                        pines TTL libres

Segunda conexión, tras retirar el FTDI
    Jetour [el mismo puerto de datos]  ← cable de datos →  [PC Windows]
```

1. Con el vehículo estacionado y el contacto encendido, deja el cable PC↔carro desconectado.
2. Localiza los dos puertos bajo el apoyabrazos central. Uno es el **USB de datos (Multimedia)** y el otro es el USB de la cámara. En mi prueba puse el selector del FTDI en **5 V**, conecté el adaptador por USB al de datos y dejé libres los pines TTL.
3. Espera unos segundos. El registro de las indicaciones de prueba usó **5 a 10 segundos** como referencia, sin medir un tiempo mínimo.
4. Retira el FTDI. Conecta el cable de Windows a **ese mismo USB de datos**.
5. Mira primero si Windows enumera una interfaz nueva. Después comprueba ADB. La aparición de la interfaz puede ocurrir con la pantalla aún negra.
6. Al salir de EDL, ADB puede quedar desactivado. En mi unidad, repetir los pasos con el FTDI volvió a habilitarlo cuando hacía falta.

**Qué significa 5 V en esta prueba.** Fue la posición del selector del adaptador que usé. Los pines TTL quedaron libres y la conexión al carro fue por el conector USB. En otros módulos, el selector puede afectar los niveles de señal, un pin de alimentación u otra parte del circuito. Consulta la ficha de tu adaptador antes de ajustar el selector.

**Verifica el cable A↔A antes de usarlo.** Hay cables con conectores idénticos y pares internos distintos. USB 3.x añade pares SuperSpeed, y algunos A↔A especiales no conectan los pares USB 2.0. El número impreso en el cable no garantiza que sirva para esta aplicación. Usar un A↔A genérico entre puertos que alimentan VBUS puede dar lugar a alimentación cruzada. Usa una conexión de mantenimiento que el fabricante o la guía de tu unidad haya verificado y cuya disposición de VBUS sea conocida. Tampoco hace falta un cable SuperSpeed si la interfaz solo expone USB 2.0. [USB-IF: estándares de cables](https://www.usb.org/cable_connector) · [USB-IF: aclaración sobre Standard-A a Standard-A](https://compliance.usb.org/index.asp?Format=Standard&UpdateFile=Cables+and+Connectors)

### Por qué un FTDI podría activar ADB

El carro, cuando actúa como host, puede reconocer un periférico por sus descriptores USB. Los FT232RL y FT232BL pueden identificarse por defecto como `0403:6001` y el CP2102 como `10C4:EA60`. Eso permite a la unidad distinguirlos sin intercambiar datos por TX/RX. Podría existir una regla de servicio, un controlador que reacciona al periférico u otro disparador asociado a su enumeración. **La regla interna no quedó demostrada.** El FTDI se retiró y el que apareció ante Windows como interfaz ADB fue el **Jetour**. [FTDI TN_100: VID/PID de FT232BL y FT232RL](https://ftdichip.com/wp-content/uploads/2020/08/TN_100_USB_VID-PID_Guidelines.pdf#page=5) · [Silicon Labs AN721: identificadores del CP2102](https://www.silabs.com/documents/public/application-notes/AN721.pdf#page=4)

## 5. Diagnóstico por USB y ADB en Windows

Instalé las Platform Tools de Android en `C:\platform-tools`. La versión observada en Windows fue **37.0.3**, ADB **1.0.41**. Conviene tener a mano un PowerShell normal del usuario de Windows. [Platform Tools](https://developer.android.com/tools/releases/platform-tools) · [Guía de ADB](https://developer.android.com/tools/adb)

```powershell
$adb = 'C:\platform-tools\adb.exe'
& $adb version
pnputil /enum-devices /connected /bus USB /ids /interfaces
& $adb devices -l
```

Compara la enumeración antes y después de enchufar el cable. En mi Windows la interfaz real del Jetour fue `SA6155P-ADP`, `18D1:4EE7`, clase `USBDevice`, iniciada con `winusb.inf`. El descriptor USB `FF/42/01` coincide con el de ADB. Si aparecen varios equipos, identifica el Jetour por la interfaz USB y el identificador que informa ADB antes de usar `-s`. [Código de transporte USB de ADB](https://android.googlesource.com/platform/system/core/+/dd7bc3319deb2b77c5d07a51b7d6cd7e11b5beb0/adb/transport_usb.c) · [Sintaxis de PnPUtil](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax)

| Lectura | Interpretación |
| --- | --- |
| Sin altas USB en Windows | La PC no vio un nuevo periférico en esa prueba. Revisa cable, puerto, modo USB, alimentación y el paso FTDI. |
| Windows ve interfaz nueva, pero ADB falla al iniciar | Primero arregla el servidor de ADB en la PC. La detección USB existe aunque el cliente no pueda consultar el servidor. |
| `unauthorized` | El dispositivo pide autorización ADB. Si no se puede ver el diálogo, la autorización es una limitación real. |
| `offline` | Existe un transporte, pero no hay sesión operativa. Comprueba cable, servidor y arranque. |
| `device` | `adbd` responde. Todavía hay que verificar si Android completó el arranque. |
| `05C6:9008` / QDLoader en Puertos COM | Estado EDL. En ese estado se usa QDL y la unidad normalmente desaparece de la lista de ADB. |

Al principio la sesión restringida de Windows no podía crear `.android` y fallaba con `Cannot mkdir ... Permission denied` o `could not read ok from ADB Server`. Los puertos 5037 y 5038 estaban libres en esa comprobación. El problema era de permisos locales del proceso ADB. En PowerShell normal se levantó el servidor en el 5038 y todas las consultas posteriores apuntaron al mismo puerto. El 5038 fue una elección del entorno y el 5037 sigue siendo el predeterminado. Cambiar de puerto por sí solo no corrige permisos del perfil.

```powershell
$port = 5038
& $adb -P $port start-server
& $adb -P $port devices -l
# Sustituye esto solo por el número de serie del Jetour observado en la lista:
$adbSerial = 'SERIE_ADB_DEL_JETOUR'
& $adb -P $port -s $adbSerial shell id
```

## 6. Identificación de la unidad y diagnóstico de F2FS

Estas son las lecturas directas de mi unidad. La pantalla mide 12,8 pulgadas.

| Dato | Resultado |
| --- | --- |
| Identificación del sistema | TINNOVE / WUTONG |
| Modelo de la unidad multimedia reportado por Android (`ro.product.model`) | `X50` |
| Qualcomm | `SA6155P`, plataforma Android `sm6150` |
| Android | 9, API 28 |
| Compilación | `PQ3B.190801.002`, incremental **254**, 17 de octubre de 2023 |
| MCU reportada | **`V 075.21.009`** |
| Tipo de compilación | `user`, `ro.debuggable=0`, `ro.secure=1` |
| Usuario ADB | `uid=2000(shell)`, contexto `u:r:shell:s0`, sin `su` disponible en la ruta consultada |
| Arranque | `sys.boot_completed` vacío tras casi 13 minutos; `SurfaceFlinger` respondía; `zygote` y `system_server` no aparecían; servicios de aplicaciones y ventanas indisponibles |
| Almacenamiento de datos | `userdata` → `/dev/block/sda10`, F2FS, punto de montaje `/data` |
| Kernel que creó el F2FS | `4.14.111-perf`, fecha registrada 2 de diciembre de 2022 |
| Arranque por slots | `_a` activo, `boot_a`, `boot_b`, `misc`; sin partición dedicada `recovery` visible en la búsqueda |

Consultas ADB de solo lectura para reproducir el diagnóstico. Si tu unidad usa nombres, servicios o rutas diferentes, lee sus valores antes de asumir equivalencias.

```powershell
& $adb -P $port -s $adbSerial shell getprop ro.product.model
& $adb -P $port -s $adbSerial shell getprop ro.board.platform
& $adb -P $port -s $adbSerial shell getprop ro.build.version.release
& $adb -P $port -s $adbSerial shell getprop ro.build.version.sdk
& $adb -P $port -s $adbSerial shell getprop ro.build.id
& $adb -P $port -s $adbSerial shell getprop ro.build.version.incremental
& $adb -P $port -s $adbSerial shell getprop ro.build.type
& $adb -P $port -s $adbSerial shell getprop ro.debuggable
& $adb -P $port -s $adbSerial shell getprop ro.boot.slot_suffix
& $adb -P $port -s $adbSerial shell getprop sys.boot_completed
& $adb -P $port -s $adbSerial shell ps -A |
  Select-String 'zygote|system_server|surfaceflinger|vold'
& $adb -P $port -s $adbSerial shell cat /proc/mounts |
  Select-String ' /data '
& $adb -P $port -s $adbSerial shell readlink -f /dev/block/bootdevice/by-name/userdata
& $adb -P $port -s $adbSerial shell cat /vendor/etc/fstab.qcom |
  Select-String ' /data '
& $adb -P $port -s $adbSerial shell dmesg |
  Select-String 'SIT is corrupted|F2FS|sda10|ufs|I/O error|vold'
```

Para la MCU, consulta la pantalla de versiones o la propiedad que exponga esa compilación. En el registro original se leyó la MCU desde Android. No asumas que se llama igual en otra versión. Si filtras un `getprop` completo, evita publicar seriales, huellas y otros identificadores privados.

La línea de arranque decisiva fue la siguiente.

```text
F2FS-fs (sda10): SIT is corrupted node# 53572 vs 53567
F2FS-fs (sda10): Failed to initialize F2FS segment manager
```

`vold` tampoco pudo preparar el almacenamiento del usuario principal. `fstab.qcom` daba este destino y banderas.

```text
/dev/block/bootdevice/by-name/userdata /data f2fs noatime,nosuid,nodev,discard latemount,wait,check,fileencryption=ice
```

La **SIT** (*Segment Information Table*, tabla de información de segmentos) contiene bitmaps y contadores de bloques válidos. El error mostró una inconsistencia al leer la estructura necesaria para montar el volumen. El `fsck.f2fs` de la unidad se ejecutó durante el inicio y reportó, entre otras cosas, `Fix the reported corruption` y `No support kernel version!`. Inmediatamente volvió a aparecer el fallo de SIT. La frase de reparación en el registro no acreditó por sí sola una corrección exitosa. [Documentación de F2FS: SIT, NAT y checkpoints](https://docs.kernel.org/filesystems/f2fs.html)

En las **9.189 líneas disponibles** no encontré errores de E/S de bloque, fallos de medio SCSI, *timeouts* ni reinicios de UFS en la búsqueda. Tampoco apareció el `health_descriptor` UFS inspeccionado para obtener desgaste o fin de vida. El hecho de que la reparación funcionara demuestra que la corrupción lógica era reparable. Si vuelve a ocurrir, habrá que buscar un problema de alimentación, UFS o apagados de la unidad, incluso si la primera lectura de errores fue limpia. [Indicadores UFS del kernel Linux](https://www.kernel.org/doc/html/v5.13/admin-guide/abi-testing.html)

**Por qué ADB no permitió el respaldo.** El bloque `/dev/block/sda10` tenía permisos `0600` y pertenecía a `root:root`. La sesión `shell` no podía leerlo. `adb pull /data` tampoco accede a los archivos de `userdata` si el volumen no está montado. La compilación `user` tiene `ro.debuggable=0`, así que `adb root` estándar no es una vía para ese caso. EDL permitió respaldar el volumen a otro nivel. El cifrado `fileencryption=ice` explica por qué la imagen cruda no es una exportación legible de fotos, apps, credenciales o ajustes. Se pueden reparar metadatos de F2FS mientras los datos del usuario permanecen cifrados. [ADB de Android 9: control de root](https://android.googlesource.com/platform/system/core/+/android-9.0.0_r42/adb/services.cpp) · [Cifrado por archivos de Android](https://source.android.com/docs/security/features/encryption/file-based)

## 7. Preparar EDL, QDL y el cargador

**ADB**, **UART** y **EDL** son mecanismos distintos. ADB permitió leer propiedades y el registro. El adaptador FTDI se usó para habilitar el acceso USB de la unidad. EDL (*Emergency Download*) es un modo Qualcomm que permite comunicarse con un cargador de servicio por USB. El dispositivo se identificó como `05C6:9008` y Windows lo mostró como **Qualcomm HS-USB QDLoader 9008 (COM3)**. El número COM se asigna en cada PC. Durante la transición es normal que desaparezca ADB y Windows haga el sonido de desconectar y conectar. [Qualcomm QDL: modos y backends](https://github.com/qualcomm/qdl#device-backends)

### Herramientas que se usaron

| Archivo o programa | Qué se usó | SHA-256 cuando aplica |
| --- | --- | --- |
| Android SDK Platform Tools | ADB para Windows 37.0.3. | Consulta [Platform Tools](https://developer.android.com/tools/releases/platform-tools). |
| [QDL 2.9.1 Windows x64](https://github.com/qualcomm/qdl/releases/download/v2.9.1/qdl-binary-windows-x64-v2.9.1.zip) | ZIP oficial portátil. Comprueba que tu ejecutable devuelve `qdl version v2.9.1` en `--version`. Se usó el backend `qud` para el COM con el controlador Qualcomm. | `5fdc8adffe46cc4a9f37dbbe91a8c91d0cc26befb3fe67f9609046a254a471d6` |
| [Controlador Qualcomm QDLoader 9008 del catálogo de Microsoft](https://www.catalog.update.microsoft.com/ScopedViewInline.aspx?updateid=bcdb99c1-fd4a-4ded-a97f-5bcf6e57fb58) | [CAB x64 usado](https://catalog.s.download.windowsupdate.com/c/msdownload/update/driver/drvs/2016/04/20855130_dae427ffe0a2d6268aa209d782d05ea874aad0dc.cab), INF `qcser.inf`, catálogo firmado por Microsoft. Windows lo publicó como `oem67.inf`. | `47b5301dce3e1639c10b8071b381227ce5237fa87973ff0282893d4e03e52fe5` |
| [7-Zip](https://www.7-zip.org/download.html) | 26.06 x64. Se usó para abrir el archivo de recuperación y revisar su contenido. | Usa la distribución oficial. |
| [Dashing Recovery IHU](https://t.me/livehacks_jetour_dashing/124) | Archivo comunitario con el kit 276. El `.7z` inspeccionado tenía **3.748.275.764 bytes**. De ahí se extrajo el programador DDR. | A continuación se identifica el ELF comprobado. |
| Docker Desktop, Debian y `f2fs-tools` | Para comprobar y reparar una copia del sistema de archivos. Usé `fsck.f2fs` 1.16.0 de Debian. | [Docker Desktop para Windows](https://docs.docker.com/desktop/setup/install/windows-install/) · [Paquete Debian](https://packages.debian.org/trixie/f2fs-tools) · [Dockerfile](./Dockerfile.txt). |

En Windows, extrae el ZIP de QDL completo para que el ejecutable conserve sus DLL. Si necesitas el controlador, expande el CAB en una carpeta temporal y comprueba el catálogo y el INF antes de agregarlo en una terminal elevada. En mi PC el controlador se agregó al almacén y Windows lo asoció cuando apareció 9008. En general `/install` puede aplicarlo a dispositivos compatibles conectados. Verifica el hardware y el fabricante antes de hacerlo.

```powershell
$qdl = 'C:\Jetour\QDL-2.9.1\qdl.exe'
& $qdl --version
& $qdl --help
$driver = 'C:\Jetour\controlador-9008'
Get-ChildItem -LiteralPath $driver -Filter '*.cat' | Get-AuthenticodeSignature
Select-String -LiteralPath (Join-Path $driver 'qcser.inf') -Pattern 'VID_05C6&PID_9008'
# Solo cuando el controlador comprobado sea adecuado para esta PC:
pnputil /add-driver "C:\Jetour\controlador-9008\qcser.inf" /install
```

Los controladores Qualcomm de Wi-Fi/Bluetooth no cubren automáticamente `05C6:9008`. QDL puede usar dos rutas según la plataforma. En mi PC `--backend=qud` usó el driver oficial de COM y no requirió reemplazarlo con WinUSB. Con `--backend=usb` en Windows el controlador requerido puede ser otro. QFIL (*Qualcomm Flash Image Loader*) y QPST se investigaron como alternativas, pero **la lectura, escritura y verificación de este caso se hicieron con QDL**. [Backends de QDL](https://github.com/qualcomm/qdl#device-backends) · [PnPUtil](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax)

### Qué cargador se usó del kit 276

Ruta dentro del archivo extraído.

```text
5. Dashing V0276/
└── boot_images/QcomPkg/SDMPkg/6150/Bin/AU/RELEASE/
    ├── prog_firehose_ddr.elf
    └── prog_firehose_lite.elf
```

| Cargador | Tamaño | SHA-256 | Resultado |
| --- | ---: | --- | --- |
| `prog_firehose_ddr.elf` | 607.844 bytes | `d331c22bbdd1a43a308f0350d8eedf753a6de9d8d4c40253029adf7bc86dde95` | Declarado como principal en `contents.xml`. Aceptado por mi unidad. |
| `prog_firehose_lite.elf` | 607.668 bytes | `9734d74d3e3e0e5f1ce39d5be82f85b259ba93b1f98817536d739bf79cc3d309` | Marcado `firehose_type="lite"`. Se inspeccionó el archivo, sin usarlo en la unidad. |

Firehose es el programa de servicio que QDL carga para dialogar con la memoria. El ELF aceptado permitió **leer primero** y luego hacer la escritura selectiva. El kit 276 no se instaló. En sus manifiestos UFS, `rawprogram_unsparse0.xml` ordenaba **12 escrituras a `userdata`** con `userdata_1.img` hasta `userdata_12.img`. `rawprogram0.xml` también referenciaba `userdata.img`. La pérdida de datos o activaciones advertida por el autor es coherente con ese alcance. Ejecutar el kit completo habría cambiado el tipo de intervención. [Publicación y guía del kit](https://t.me/s/livehacks_jetour_dashing/122)

Debe coincidir el cargador con el hardware, el modo de arranque seguro y el tipo de almacenamiento. EDL puede estar disponible con un cargador firmado determinado y rechazar otro. Un hash identifica un archivo, pero no certifica por sí solo su compatibilidad. Si el programador es rechazado, la GPT no se puede leer o los tamaños difieren, detén la prueba allí. Elegir un archivo cualquiera por decir `6150` o `Android 9` no es un criterio de compatibilidad.

### Entrada de ADB a EDL comprobada en el caso

En mi unidad, con el puerto Multimedia y el mismo cable USB de datos ya conectados, confirmé `device` por ADB y usé esta transición. Cambiar de modo reinicia la unidad multimedia y deja su interfaz fuera de servicio durante la intervención. Coordina el acceso con el vehículo estacionado, alimentación estable y una PC que no entre en suspensión. Antes de cambiar de modo identifica el **Jetour** en la salida de ADB.

```powershell
$loader = 'C:\Jetour\prog_firehose_ddr.elf'
Get-FileHash -Algorithm SHA256 -LiteralPath $loader
& $adb -P $port -s $adbSerial get-state
& $adb -P $port -s $adbSerial reboot edl
pnputil /enum-devices /connected /bus USB /ids /interfaces
& $qdl --backend=qud list
```

Comprueba `05C6:9008` y el COM en Windows. El identificador que dé `qdl list` para el destino EDL puede ser **diferente** del que muestra `adb devices`. Si usas `--serial=...`, pasa el identificador de QDL observado y evita concatenaciones ambiguas en PowerShell. Una cadena vacía debe detener el flujo si la necesitas para identificar el destino. En una ejecución, una mala composición de argumentos hizo que QDL intentara abrir el identificador como archivo. Falló en la **lectura previa**, sin escribir. Construir `('--serial=' + $edlSerial)` como argumento independiente corrigió la invocación.

## 8. Leer la GPT y respaldar userdata

El objetivo de esta primera sesión es obtener información. En QDL, `0/LBA+cantidad` se interpreta como **LUN 0, sector de inicio y cantidad de sectores**. Para una partición con nombre, `0/userdata` selecciona el LUN local y el nombre GPT. Verifica `--help` de tu versión, tipo de almacenamiento y geometría antes de usar números. Una lectura incompleta o una escritura de restauración son actividades distintas. [QDL: operaciones raw](https://github.com/qualcomm/qdl/blob/master/docs/raw-io.md)

En el caso se leyeron primero **8 sectores de 4.096 bytes** desde LBA 0 del LUN 0 para la GPT primaria, y un sector en el inicio de `userdata`. Ocho sectores cubrieron la tabla de esta unidad. Si el CRC no se puede comprobar porque la tabla se extiende más allá de lo leído, amplía la lectura de la GPT según su cabecera. ADB dio un enlace a un bloque Linux. La ubicación que usa QDL sale de la GPT de la **UFS real**.

```powershell
# Identificadores ilustrativos. Rellena solo después de identificar el equipo en qdl list.
$edlSerial = 'ID_EDL_OBSERVADO'
$base = @('--backend=qud', '--storage=ufs', '--skip-reset', ('--serial=' + $edlSerial), $loader)
$gpt = 'C:\Jetour\gpt-lun0.bin'
& $qdl @base read '0/0+8' $gpt
if ($LASTEXITCODE -ne 0) { throw 'No se pudo leer la GPT' }
python .\herramientas\jetour_delta.py gpt --gpt $gpt --lun 0 --sector 4096
```

La herramienta `gpt` comprueba el CRC32 de cabecera y entradas, y devuelve la única partición `userdata` del LUN indicado. LUN y sector son parámetros que se confirman con tu lectura, no valores que el script pueda deducir del nombre del archivo.

**Geometría confirmada únicamente para esta unidad.**

| Campo | Valor |
| --- | ---: |
| LUN físico UFS | 0 |
| LBA inicial `userdata` | 4.279.816 |
| Cantidad de sectores | 9.695.731 |
| Tamaño de sector lógico | 4.096 bytes |
| LBA final inclusivo | 13.975.546 |
| Tamaño de la imagen cruda | 39.713.714.176 bytes, 39,71 GB decimales, aproximadamente 36,99 GiB |

Para la prueba de un sector usé el inicio de `userdata` observado y comprobé que el tamaño real de lectura fuera **4.096 bytes**. Si continúas en Firehose, las invocaciones separadas se deben hacer tal como lo admita QDL con el dispositivo ya en ese modo. Usar `--skip-reset` permitió varias lecturas sin volver a Android. Para comprobar identidad sobre un dispositivo recién conectado, QDL también admite agrupar varias lecturas en la misma invocación.

Para leer la partición completa, escribí primero un archivo `.partial` y lo renombré tras comprobar el resultado y el tamaño. La operación tardó alrededor de **18 minutos de lectura** a unos **36 MB/s**. Usa una carpeta local como `C:\Jetour` y calcula el espacio a partir de los bytes que devuelve tu GPT. Para repetir el procedimiento completo en Windows reserva espacio para el respaldo y otra copia del mismo tamaño.

```powershell
$dest = 'C:\Jetour'
$original = Join-Path $dest 'userdata-original.img'
$partial = $original + '.partial'
$checksum = $original + '.sha256'
# $expectedBytes debe provenir de tu propia GPT.
$expectedBytes = [int64]39713714176
if ((Test-Path -LiteralPath $partial) -or (Test-Path -LiteralPath $original) -or
    (Test-Path -LiteralPath $checksum)) {
  throw 'Elige un destino nuevo para conservar los archivos existentes'
}
& $qdl @base read '0/userdata' $partial
if ($LASTEXITCODE -ne 0 -or (Get-Item -LiteralPath $partial).Length -ne $expectedBytes) {
  throw 'Lectura incompleta. Conserva el .partial para diagnosticar'
}
$digest = (Get-FileHash -LiteralPath $partial -Algorithm SHA256).Hash.ToLowerInvariant()
[IO.File]::Move($partial, $original)
"{0}  {1}" -f $digest, (Split-Path -Leaf $original) | Set-Content -LiteralPath $checksum -Encoding Ascii
```

Conserva al menos una copia física con su hash **antes de probar cualquier reparación**. El hash de mi respaldo fue `2a683debd52fdbc43e1bc3dfd482fb7715235efb026348290adcac6bd97d8a9c`. Es una referencia del caso, no un hash que deba dar otro vehículo.

En la prueba de salida de EDL y al completar el respaldo se usó el reinicio de QDL tras acabar la lectura. El puerto COM desapareció. ADB necesitó en otro momento repetir la secuencia FTDI. Un evento de desconexión mientras se cambia de modo es distinto de perder el USB **durante** una operación activa. Conserva cable, alimentación y contacto estables mientras QDL esté trabajando y registra el último comando confirmado si algo se corta.

## 9. Preparar Linux en la misma PC con Windows

Puedes seguir el procedimiento completo desde Windows. PowerShell ejecuta ADB, QDL y la comparación de archivos. Docker Desktop ejecuta la herramienta Linux `fsck.f2fs` sobre una copia local del respaldo. Para una imagen de unos 40 GB, reserva **al menos 90 GB libres** antes de empezar para el original, su copia de trabajo y las herramientas. Si quieres guardar una tercera imagen completa de comprobación, reserva otros 40 GB.

1. Abre PowerShell y ejecuta `wsl --status`. Si WSL no está instalado, abre PowerShell como administrador, ejecuta `wsl --install` y reinicia si Windows te lo pide. [Instalar WSL](https://learn.microsoft.com/es-es/windows/wsl/install)
2. Instala y abre Docker Desktop para Windows. En **Settings → General**, activa **Use the WSL 2 based engine** si ves esa opción. Usa el modo de contenedores Linux. [Docker Desktop para Windows](https://docs.docker.com/desktop/setup/install/windows-install/) · [Docker con WSL 2](https://docs.docker.com/desktop/features/wsl/)
3. En PowerShell ejecuta `docker info --format '{{.OSType}}'`. Debe mostrar `linux`. Conserva tu respaldo y su hash en una carpeta local, como `C:\Jetour`. Para los comandos siguientes, abre PowerShell en la carpeta que contiene `herramientas`.

Docker es la ruta de esta guía para tener la misma versión de las herramientas. Si ya usas Linux dentro de WSL 2, también puedes trabajar allí con `f2fs-tools` y `util-linux` siempre que tu entorno permita crear un dispositivo loop, leer su sector lógico y verificar que coincida con la imagen. Los pasos de diagnóstico y reparación se ejecutan sobre un archivo. ADB y QDL se siguen usando en Windows.

## 10. Reparación del clon y generación del delta

### Conservar el original y preparar el contenedor

Usé Docker y `fsck.f2fs` para trabajar sobre una copia separada de mi respaldo. En Windows, crea la copia con PowerShell.

```powershell
$original = 'C:\Jetour\userdata-original.img'
$clon = 'C:\Jetour\userdata-reparada.img'
if (Test-Path -LiteralPath $clon) {
  throw 'Elige otro nombre. Ya existe una copia de trabajo'
}
Copy-Item -LiteralPath $original -Destination $clon -ErrorAction Stop
if ((Get-FileHash -LiteralPath $original -Algorithm SHA256).Hash -ne
    (Get-FileHash -LiteralPath $clon -Algorithm SHA256).Hash) {
  throw 'La copia no coincide con el respaldo'
}
docker build -t jetour-f2fs-tools:debian-trixie -f herramientas/Dockerfile herramientas
if ($LASTEXITCODE -ne 0) { throw 'Falló la construcción del contenedor' }
docker run --rm --network none jetour-f2fs-tools:debian-trixie fsck.f2fs -V
```

La verificación vuelve a leer ambos archivos completos. El contenedor solo recibe **la copia de trabajo** como `/userdata.img`. Guarda el original con su hash para la comparación y para poder volver al estado inicial de los sectores que vas a tocar.

### Qué falló en la primera comprobación

- La herramienta de Debian 1.16.0 admite `--dry-run`. En esa compilación la opción `-N` de versiones más recientes se rechazó. Consultar `-h` o `--help` evita copiar parámetros de otra versión.
- Al montar el archivo original de solo lectura con Docker, `fsck.f2fs` devolvió `Failed to open the device!` aun con `--dry-run`. El programa intentaba abrir el archivo con acceso de escritura. Se cambió a un clon separado en modo de simulación.
- La primera simulación con el clon como archivo regular asumió **512 bytes por sector** e indicó que actualizaría el superbloque. Las dos copias de la cabecera F2FS, en los offsets 1.024 y 5.120, reportaban **4.096 bytes por sector y por bloque**. La simulación no modificó su contenido. Para el intento real se presentó el clon como un **dispositivo loop con sector lógico de 4.096 bytes**. Tanto el tamaño del dispositivo loop como el de las cabeceras se verificaron antes de reparar.
- En Debian 1.16.0 `-q` requiere un valor. `-q 1` preservó límites de cuotas; escribir solo `-q` consumía la ruta del dispositivo como argumento. Ese primer intento terminó antes de escribir en el clon. [Ayuda de fsck.f2fs en Debian](https://manpages.debian.org/trixie/f2fs-tools/fsck.f2fs.8.en.html) · [Manual de losetup y --sector-size](https://kernel.googlesource.com/pub/scm/utils/util-linux/util-linux/+/master/sys-utils/losetup.8.adoc)

La imagen mostraba las características F2FS `encrypt`, `verity` y `quota_ino`. El modo de simulación a 4 KB recorrió **53.567 nodos**, encontró bits de la SIT fuera de consistencia y marcó un fallo en el conteo de segmentos libres. También aparecieron mensajes repetidos de cuotas. El volumen completo seguía midiendo lo indicado en la GPT. El campo `Max image size` de fsck describía lo que encontró la herramienta en el sistema de archivos y no fue razón para recortar la imagen.

### Simulación, reparación y comprobación del clon

Este ejemplo usa [f2fs-clon.sh](./f2fs-clon.sh). Para una variante con sector de 512, cambia el argumento solo si la GPT y los superbloques lo confirman. Docker recibe permisos para configurar un dispositivo loop de su VM. La carpeta USB del carro y el archivo original quedan fuera de sus montajes.

```powershell
$fsckScript = (Resolve-Path -LiteralPath '.\herramientas\f2fs-clon.sh').Path
function Invoke-JetourFsck([string]$mode) {
  $dockerArgs = @(
    'run', '--rm', '--network', 'none', '--read-only',
    '--cap-drop', 'ALL', '--cap-add', 'MKNOD', '--cap-add', 'SYS_ADMIN',
    '--security-opt', 'no-new-privileges',
    '--device-cgroup-rule', 'c 10:237 rwm',
    '--device-cgroup-rule', 'b 7:* rwm',
    '--tmpfs', '/jetour-validation:nodev,nosuid,noexec',
    '--mount', "type=bind,src=$clon,dst=/userdata.img",
    '--mount', "type=bind,src=$fsckScript,dst=/f2fs-clon.sh,readonly",
    'jetour-f2fs-tools:debian-trixie', 'sh', '/f2fs-clon.sh', $mode, '4096'
  )
  & docker @dockerArgs
  if ($LASTEXITCODE -ne 0 -and $mode -ne 'simular') {
    throw "Falló la etapa $mode. Revisa la salida antes de continuar"
  }
}

Invoke-JetourFsck simular
```

Revisa la salida de la simulación antes de decidir. `fsck.f2fs` puede devolver un código distinto de cero al detectar inconsistencias. Si Docker o `losetup` fallan antes de que `fsck.f2fs` lea la imagen, primero resuelve ese problema. Solo pasa a la reparación si identificaste inconsistencias en F2FS y confirmaste la geometría y el archivo de trabajo.

```powershell
Invoke-JetourFsck reparar
Invoke-JetourFsck comprobar
Get-FileHash -LiteralPath $clon -Algorithm SHA256
```

El equivalente de la reparación efectiva fue `fsck.f2fs --no-kernel-check -f -y -q 1 "$loop_disk"`. La pasada que encontró y corrigió inconsistencias regresó código 1. Lo decisivo fue la verificación completa posterior con `--dry-run --no-kernel-check -f`, que devolvió código 0 y marcó como correctos tanto el bitmap de la SIT como el conteo de segmentos libres. Linux montó el clon como F2FS en **solo lectura** con `ro,norecovery`. El ensayo no sustituyó una prueba con el kernel y el cifrado del carro. El original y la imagen final conservaron el tamaño y la geometría de 4 KB.

### Obtener los bloques que cambiaron

El procedimiento compara cada sector lógico de la imagen original con su equivalente en la imagen reparada. Agrupa sectores consecutivos y conserva **dos binarios por rango**, el anterior y el reparado. Cada entrada del manifiesto incluye tamaño de sector, sector relativo al inicio de la imagen, LBA absoluto del dispositivo, longitud y hashes. Fórmula:

```text
LBA absoluto = LBA inicial de userdata en su GPT + índice relativo del sector
offset dentro de la imagen = índice relativo × tamaño lógico del sector
```

Incluí [jetour_delta.py](./jetour_delta.py), un script de Python 3.10+ sin dependencias externas. Lee archivos locales. El modo `crear` compara las imágenes completas, verifica los CRC de la GPT, calcula los hashes de las dos imágenes y guarda un ZIP nuevo sin sobrescribir. El modo `verificar` valida la integridad de cada binario, los límites de los rangos y, si le das las imágenes, los sectores referenciados. Ese modo comprueba **solo esos rangos** en las imágenes. Calcula aparte el SHA-256 de una imagen completa cuando necesites verificarla.

```powershell
$gpt = 'C:\Jetour\gpt-lun0.bin'
$delta = 'C:\Jetour\mi-delta.zip'
python .\herramientas\jetour_delta.py crear --gpt $gpt --lun 0 --sector 4096 --original $original --reparada $clon --salida $delta
if ($LASTEXITCODE -ne 0) { throw 'Falló la comparación de las imágenes' }
python .\herramientas\jetour_delta.py verificar --zip $delta --gpt $gpt --lun 0 --sector 4096 --original $original --reparada $clon
if ($LASTEXITCODE -ne 0) { throw 'El delta no pasó la verificación' }
```

En mi caso se detectaron **22 sectores diferentes en 14 rangos**. Para confirmar que esos eran todos los cambios, apliqué los rangos a una copia adicional del respaldo y comprobé que la reconstrucción coincidía con la imagen reparada completa, de **39.713.714.176 bytes**.

El ZIP del caso pesó **23.049 bytes** porque los binarios se comprimen. Cada sentido del delta contiene **90.112 bytes sin comprimir**. Se volvió a abrir el ZIP, se comprobó el CRC de sus entradas y se verificaron los hashes individuales. El SHA-256 de la imagen reparada fue `f1bdc6bad64a309d093315470d9e61d8c8dfd2e08cd76a5eab5e43e1f6c48f37`. El del ZIP fue `4cb8df72e05a6048c0cc5065ed82bca63fe7f9723cd67fc63cdbe8f3fdd5f2ad`. Estos hashes documentan mi caso. Cada vehículo debe generar los suyos.

## 11. Validar y aplicar únicamente los sectores modificados

El ZIP reúne los sectores anteriores y reparados con un manifiesto para validarlos. En mi carro escribí únicamente los 22 sectores comprobados dentro de `userdata`. Conserva el respaldo y la copia reparada en tu carpeta de trabajo para poder comparar ambos estados.

### Validar en Windows antes de preparar el acceso al carro

1. Guarda el SHA-256 del ZIP que generaste con `Get-FileHash -LiteralPath $delta -Algorithm SHA256`. Conserva las imágenes y los registros de tu unidad en la carpeta local de trabajo.
2. En Windows, ejecuta `jetour_delta.py verificar` con el respaldo original y, si la tienes local, la GPT del vehículo. Se deben validar **todos los archivos originales y reparados**. En mi caso Windows comparó por búsqueda de 64 bits los **90.112 bytes originales** del ZIP con el respaldo local. Coincidieron los **28 archivos binarios** de los 14 rangos.
3. Una vez validado el ZIP, extráelo en una carpeta nueva, separada del respaldo. Comprueba que la geometría del manifiesto corresponde a la GPT. Mantén los binarios `original` y `reparado` para poder distinguir los dos estados.

### Puerta de lectura en vivo antes de autorizar escritura

El acceso de escritura se evaluó en una segunda operación. Primero se confirmó el dispositivo Qualcomm y su GPT. Se usó **QDL read** para volver a leer los 14 rangos en una sola sesión. Cada archivo leído debía coincidir **en longitud y SHA-256** con el lado original del ZIP. Los 22 bloques coincidieron. Si tu módulo difiere en cualquier rango, interrumpe el procedimiento de escritura. Puede haber divergido desde el respaldo o puedes estar usando una imagen o un LUN incorrectos. Este método compara los sectores previstos y la GPT. No vuelve a verificar por completo los 39,71 GB del dispositivo justo antes de escribir.

Ejemplo para generar comandos de **lectura local**, a partir de tu propio manifiesto ya validado. El ejemplo supone que `$qdl` y `$base` vienen de la sección EDL y que `$root` apunta al ZIP ya extraído. Comprueba la versión y la sintaxis de QDL antes de usarlo.

```powershell
$root = 'C:\Jetour\delta-propio'
$manifest = Get-Content -Raw -LiteralPath (Join-Path $root 'manifest.json') | ConvertFrom-Json
$ranges = @($manifest.ranges)
$verifyDir = Join-Path $root 'lectura-previa'
if (Test-Path -LiteralPath $verifyDir) { throw 'Usa un directorio de lectura nuevo' }
New-Item -ItemType Directory $verifyDir | Out-Null

$readOps = foreach ($range in $ranges) {
  'read'
  ('{0}/{1}+{2}' -f $manifest.ufs_lun, $range.ufs_lba, $range.sectors)
  (Join-Path $verifyDir ('lba-{0}.bin' -f $range.ufs_lba))
}
& $qdl @base @readOps
if ($LASTEXITCODE -ne 0) { throw 'Falló la lectura previa; detén el proceso' }
foreach ($range in $ranges) {
  $actual = Join-Path $verifyDir ('lba-{0}.bin' -f $range.ufs_lba)
  $length = [int64]$range.sectors * [int64]$manifest.sector_size_bytes
  if ((Get-Item -LiteralPath $actual).Length -ne $length -or
      (Get-FileHash -LiteralPath $actual -Algorithm SHA256).Hash -ne $range.source_sha256) {
    throw "El estado del LBA $($range.ufs_lba) difiere del respaldo"
  }
}
```

### Qué se escribió y en qué orden

En esta unidad, `fsck.f2fs` registró que duplicó el *checkpoint* válido desde el bloque relativo 512 hacia la posición 1024. La cabecera del otro *checkpoint* en el bloque relativo 1024 se dejó para el final. La lógica fue validar el resto de los cambios antes de escribir la cabecera que completa ese conjunto de metadatos. Ese orden corresponde a los metadatos observados aquí. Para un caso distinto, identifica el *checkpoint* que tu reparación modifica usando su registro y su GPT. Escribir datos raw es una operación que puede quedar a medias si la conexión se interrumpe.

| Sector relativo | LBA absoluto en LUN 0 | Sectores | Etapa en este caso |
| ---: | ---: | ---: | --- |
| 1.027 | 4.280.843 | 2 | Primer lote |
| 1.031 | 4.280.847 | 2 | Primer lote |
| 1.534 | 4.281.350 | 1 | Primer lote |
| 1.866 | 4.281.682 | 1 | Primer lote |
| 1.877 | 4.281.693 | 1 | Primer lote |
| 2.341 | 4.282.157 | 1 | Primer lote |
| 2.362 | 4.282.178 | 1 | Primer lote |
| 2.365 | 4.282.181 | 1 | Primer lote |
| 2.379 | 4.282.195 | 1 | Primer lote |
| 1.808.689 | 6.088.505 | 2 | Primer lote |
| 3.023.271 | 7.303.087 | 1 | Primer lote |
| 3.028.553 | 7.308.369 | 1 | Primer lote |
| 3.300.702 | 7.580.518 | 6 | Primer lote |
| 1.024 | 4.280.840 | 1 | Cabecera escrita al final |

**La tabla anterior es evidencia de mi caso, no una lista de LBA para copiar a otro vehículo.** Si estás preparando tu primera escritura, valida el lote propuesto sector a sector antes de ejecutar, confirma el destino y conserva la posibilidad de seguir en EDL si algo falla. Mantén estable la alimentación y el cable mientras se ejecutan los comandos.

La forma de cada operación raw de escritura es la siguiente. Los argumentos salen del rango de **tu propia imagen reparada**, previamente inspeccionado y comparado. El archivo usado en `write` viene del directorio `reparado`. El directorio `original` conserva los bytes anteriores para diagnóstico o un plan de recuperación evaluado por separado.

```powershell
# Pseudoparámetros: completa el sector, el conteo y el binario a partir
# del manifiesto validado de tu propia unidad, con la geometría probada.
$target = '{0}/{1}+{2}' -f $manifest.ufs_lun, $range.ufs_lba, $range.sectors
$payload = Join-Path $root $range.repaired
$length = [int64]$range.sectors * [int64]$manifest.sector_size_bytes
if ((Get-Item -LiteralPath $payload).Length -ne $length -or
    (Get-FileHash -LiteralPath $payload -Algorithm SHA256).Hash -ne $range.repaired_sha256) {
  throw 'El binario de reparación no coincide con ese rango'
}
# Con el rango, el vehículo y la escritura verificados y autorizados:
& $qdl @base write $target $payload
if ($LASTEXITCODE -ne 0) { throw 'La escritura puede ser parcial; detén la operación' }
```

QDL 2.9.1 permite agrupar operaciones de la forma `write destino binario read destino binario...` según su ayuda. En este caso se hizo una prelectura conjunta, se escribieron los **21 sectores del primer lote**, se volvieron a leer y se compararon, y solo entonces se escribió la cabecera. Se hizo una nueva lectura de los 14 rangos y **todos coincidieron en tamaño y SHA-256 con el lado reparado**. `--skip-reset` mantuvo la unidad en EDL para verificar. Si falla una escritura o lectura, registra qué rangos pasaron y qué estado observa Windows. Un segundo lote o un reinicio pueden complicar la recuperación mientras todavía haya una escritura parcial sin delimitar. [QDL: sintaxis raw y verificación](https://github.com/qualcomm/qdl/blob/master/docs/raw-io.md)

## 12. Confirmar el arranque y evaluar una recaída

Tras verificar los 22 bloques, ejecuté el reinicio de salida de EDL con QDL. En Windows devolvió código 0 y la interfaz Qualcomm desapareció. Durante **45 segundos** Windows no volvió a enumerar ADB. En esa PC, la ausencia de ADB era posible después de perder el modo de diagnóstico y no permitía decidir si Android había arrancado. Al revisar la pantalla confirmé que la falla se había solucionado.

```powershell
# Solo después de verificar todos los rangos escritos:
& $qdl --backend=qud ('--serial=' + $edlSerial) reset
if ($LASTEXITCODE -ne 0) { throw 'No quedó confirmado el reinicio desde EDL' }
```

La escritura se limitó a `userdata`. Se conservaron la unidad original y los binarios instalados de la compilación **254** y de la **MCU `V 075.21.009`**. No se hizo un inventario posterior de cada app, ajuste o licencia. Tampoco quedó registrada una segunda lectura ADB completa de `sys.boot_completed` ni una prueba documentada separada de cada cámara, función o control después de que indiqué que estaba solucionado.

Si haces la recuperación en tu vehículo, deja registrados estos puntos con el carro estacionado:

- Inicio de la interfaz principal y estabilidad después de apagar y volver a encender.
- Imagen de reversa y direccionales donde estén disponibles, y comportamiento después de la primera activación.
- Audio, mandos del volante, táctil y climatización. Cualquier función cuya comprobación falte debe quedar como pendiente.
- `System Version` y MCU en la pantalla de versiones o mediante diagnóstico.
- Si vuelve ADB al repetir el acceso FTDI, `/proc/mounts` para `/data`, `sys.boot_completed`, procesos Android y líneas F2FS del kernel.

Si el montaje vuelve a fallar, distingue un problema nuevo de la inconsistencia anterior. Conserva las capturas de antes y después, compara los errores exactos y consulta disponibilidad de indicadores de UFS. Una recaída con errores de medio, E/S o reinicios del controlador justifica diagnóstico de hardware. En un caso sin retroiluminación, video ni comunicación, la ruta de alimentación, masa y conectores sigue siendo prioritaria.

## 13. Alternativas, archivos y referencias

### Alternativas investigadas

- **Reinicio manual y fusibles.** Son verificaciones iniciales. En mi caso hubo reacción visual al reinicio y la falla persistió. El hecho de que otro propietario recupere la pantalla con el reinicio no demuestra que tenga corrupción de F2FS.
- **Ver la pantalla con scrcpy.** Puede ayudar si Android completa el arranque y ADB está autorizado, pero sospechas de la salida de video, cable o pantalla. En mi unidad faltaban `zygote` y `system_server`. Ese resultado debilitaba el enfoque de diagnosticar solamente la salida de pantalla. [Relato de scrcpy en un Dashing](https://www.drive2.ru/l/716957448686025160/) · [Proyecto scrcpy](https://github.com/Genymobile/scrcpy)
- **Recrear `/data` sin reinstalar.** El Canal LiveHacks muestra dos formas de restablecer datos desde una interfaz funcional. Para pantalla negra, se investigó el recovery. Android 9 en dispositivos A/B puede alojarlo dentro de `boot_a`/`boot_b` aunque no haya una partición `recovery` separada. En mi unidad había esas particiones y archivos de configuración relacionados. Quedó sin probar que el recovery tuviera la opción deseada y fuera accesible. Un restablecimiento AOSP puede formatear `/data`, `/cache` y `/metadata` donde existan, además de ejecutar funciones del fabricante. Borrar la partición y confiar en el autoformateo tampoco estaba respaldado aquí. La entrada de `/data` observada no llevaba `formattable`, que es una condición del flujo de autoformateo de AOSP 9. Si valoras la recuperación, preserva el respaldo y las claves de la unidad. Ciertas operaciones de restablecimiento eliminan claves y la imagen cruda por sí sola no garantiza el acceso a los datos después. [Restablecimiento en LiveHacks](https://t.me/s/livehacks_jetour_dashing/8) · [Recovery en A/B](https://source.android.com/docs/core/architecture/partitions/ramdisk-partitions) · [Código de restablecimiento Android](https://android.googlesource.com/platform/bootable/recovery/+/aac9d9fcf8fea7bffa69746f1a34d0ffa555868b/recovery.cpp#718) · [Condición formattable en Android 9](https://android.googlesource.com/platform/system/core/+/refs/tags/android-security-9.0.0_r70/fs_mgr/fs_mgr.cpp#806)
- **Reinstalar la 254 exacta.** Es una posibilidad si se confirma una imagen de servicio para esa placa, mercado y configuración. En esta investigación no se verificó un paquete de reinstalación 254 para la unidad ecuatoriana. La identificación requiere la placa, el mercado y la configuración.
- **Kit comunitario 276 o 279.** Son compilaciones distintas. La guía de 276 tiene un alcance declarado para ciertas variantes con Android 9 y excluye otras como Android 10 y AWD. El anuncio inicial del 276 mencionaba MCU 097 en relación con 279. En la publicación posterior del paquete 279, el mismo autor documentó 095 y la ofreció junto con el archivo. Son indicaciones de publicaciones distintas. Ese historial refuerza la necesidad de comprobar la variante y el paquete exactos. Eso no acredita que sirvan para la **254 con MCU `V 075.21.009`** de mi carro. Del paquete 276 solo usé el ELF DDR aceptado. [Kit 276](https://t.me/s/livehacks_jetour_dashing/122) · [Anuncio del kit 279 y MCU 095](https://t.me/s/livehacks_jetour_dashing?before=174)
- **QFIL u otro programador.** QFIL se usa en flujos Qualcomm compatibles. No es el nombre de un modo ni su instalación hace que el vehículo aparezca en Windows. El puerto 9008 es una señal del estado EDL. Un flujo de servicio requiere el controlador, un cargador aceptado y una selección correcta de operaciones. En este caso QDL permitió delimitar lo que se leía y escribía. Las herramientas o paquetes de otras plataformas, por ejemplo MediaTek, no corresponden solo porque el equipo lleve Android.
- **Sustituir la IHU.** La referencia física completa y el emparejamiento por VIN y código de configuración importan. La recuperación del módulo original hizo innecesario cambiarlo en este caso.

### Inventario y publicación

| Material | Uso |
| --- | --- |
| Este `README.md` | Manual completo del caso y procedimiento para el repositorio. |
| [`herramientas/jetour_delta.py`](./jetour_delta.py) | Inspeccionar GPT con CRC y crear o verificar un delta de **tu propio** respaldo. Solo hace operaciones en archivos de la computadora. |
| [`herramientas/Dockerfile`](./Dockerfile.txt) y [`herramientas/f2fs-clon.sh`](./f2fs-clon.sh) | Ejecutar Linux y simular, reparar o comprobar el clon en geometría controlada. |
| Imagen original, imagen reparada y sus `.sha256` | Copias privadas del vehículo. Conserva originales según tus necesidades de recuperación. |
| ZIP de bloques propio, lecturas QDL y logs sin editar | Evidencia privada, con posible información de la unidad y metadatos del usuario. Prepara el ZIP nuevo para cada vehículo. |
| Cargador Firehose, kit de fábrica, controladores, ADB, QDL y 7-Zip | Descarga de las fuentes citadas, según compatibilidad y licencia. Este repositorio ofrece enlaces y hashes. |
| Fotos y capturas que añadas al blog | Oculta VIN, serial USB, etiquetas con identificadores, perfiles y rutas privadas. Publica la referencia del módulo solo con el identificador verificado. |

Las imágenes completas y el ZIP de mi unidad no forman parte del material público. Un paquete de reparación derivado de un respaldo particular podría contener datos o metadatos de ese vehículo y resultar incorrecto para otro. El material reutilizable es el procedimiento y la herramienta para generar y comprobar **tu propio delta**.

### Referencias técnicas y comunitarias

- [Android Developers: ADB](https://developer.android.com/tools/adb) y [descargas de Platform Tools](https://developer.android.com/tools/releases/platform-tools).
- [Qualcomm QDL 2.9.1](https://github.com/qualcomm/qdl/releases/tag/v2.9.1), [operaciones raw](https://github.com/qualcomm/qdl/blob/master/docs/raw-io.md) y [documentación de servicio EDL](https://github.com/qualcomm-linux/meta-qcom/blob/master/docs/flashing.md).
- [Microsoft Update Catalog: controlador QDLoader probado](https://www.catalog.update.microsoft.com/ScopedViewInline.aspx?updateid=bcdb99c1-fd4a-4ded-a97f-5bcf6e57fb58) y [PnPUtil](https://learn.microsoft.com/en-us/windows-hardware/drivers/devtest/pnputil-command-syntax).
- [Linux: estructura F2FS](https://docs.kernel.org/filesystems/f2fs.html), [f2fs-tools](https://git.kernel.org/pub/scm/linux/kernel/git/jaegeuk/f2fs-tools.git/) y [AOSP: cifrado basado en archivos](https://source.android.com/docs/security/features/encryption/file-based).
- [UEFI: formato GPT](https://uefi.org/specifications) y [util-linux: losetup](https://kernel.googlesource.com/pub/scm/utils/util-linux/util-linux/+/master/sys-utils/losetup.8.adoc).
- [FTDI TN_100](https://ftdichip.com/wp-content/uploads/2020/08/TN_100_USB_VID-PID_Guidelines.pdf) y [Silicon Labs: CP2102](https://www.silabs.com/documents/public/data-sheets/CP2102-9.pdf).
- [Jetour Ecuador: posventa](https://www.jetourecuador.com/posventa), [manual del Dashing](https://jetour-ru.com/media-link/dashing-manual), [LiveHacks Jetour Dashing](https://t.me/s/livehacks_jetour_dashing) y [repositorio comunitario de conocimiento](https://dashing-db.ru/).

**Resultado de este caso:** la unidad original volvió a funcionar después de reconstruir metadatos F2FS y aplicar 22 sectores verificados de su propia imagen. La firma útil para comparar con otro caso es **ADB operativo, `/data` sin montar y errores F2FS en el bloque de `userdata`**. Esa combinación permite plantear una reparación localizada. Una pantalla negra por sí sola admite muchas causas.
