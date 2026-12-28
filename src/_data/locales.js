// Páginas locales de Álava. Cada una con su propio texto: no se hacen páginas en serie cambiando el municipio.
// «encaja» elige las ayudas destacadas de la página a partir de los datos (nunca se escriben a mano).
import convocatorias from "./convocatorias.js";
import tipos from "./tipos.js";

const alava = (a) => a.territorios.includes("Álava");
const paginas = [
  {
    slug: "subvenciones-para-contratar-en-vitoria", menu: "Contratar en Vitoria", tipo: "contratacion", necesidad: "contratar",
    titulo: "Subvenciones para contratar en Vitoria-Gasteiz | Estorkia",
    descripcion: "Ayudas para contratar en Vitoria-Gasteiz: quién las convoca, qué miran de la persona y del contrato, y qué revisar antes de firmar el alta.",
    h1: "Subvenciones para *contratar* en Vitoria-Gasteiz",
    respuesta: "Sí, hay ayudas para contratar en Vitoria-Gasteiz. Las convocan sobre todo el Ayuntamiento, para empresas con centro de trabajo en la ciudad, y Lanbide, para toda Euskadi. Casi todas miran dos cosas: la situación de la persona el día del alta y el tipo de contrato que firmas.",
    bloques: [
      ["Dos puertas a las que llamar", [
        "El Ayuntamiento de Vitoria-Gasteiz suele fijarse en vecinos y vecinas en desempleo y en que el puesto esté en la ciudad. Si tu empresa tiene el domicilio en otro municipio pero abre aquí un centro de trabajo, no te descartes: conviene leer qué pide cada convocatoria sobre la sede.",
        "Lanbide trabaja con colectivos concretos, como jóvenes sin experiencia o personas que acaban un curso con compromiso de contratación. En ese segundo caso la persona no la buscas por tu cuenta: sale del grupo que se ha formado, así que hay que hablar con el centro antes de empezar a hacer entrevistas."
      ]],
      ["Una situación habitual", [
        "Imagina una peluquería del centro que necesita a alguien más para las tardes. Antes de publicar la oferta le interesa saber si la candidata debe llevar un tiempo inscrita en Lanbide, si vale la media jornada y cuántos meses hay que mantener el puesto. Con esas tres respuestas, elegir entre dos personas parecidas cambia bastante. Preguntarlo cuando el alta ya está hecha llega tarde."
      ]],
      ["Pasar a indefinido también cuenta", [
        "No todo es fichar a alguien nuevo. Si tienes a una persona con contrato temporal, en prácticas o de relevo y quieres que se quede, hay líneas que apoyan esa conversión. El calendario aprieta: la fecha en que vence el contrato manda, así que apúntala y mira qué se convoca unas semanas antes."
      ]]
    ],
    preparar: ["Una ficha del puesto: funciones, horario y salario previsto.", "El informe de plantilla media de los últimos doce meses, que te da la gestoría.", "Los certificados de estar al corriente con Hacienda y con la Seguridad Social.", "La demanda de empleo de la persona, con la fecha en que se inscribió.", "La dirección exacta del centro donde va a trabajar."],
    errores: [
      ["Dar de alta el lunes y preguntar el viernes.", "La situación de la persona suele comprobarse con la fecha del alta. Si ese día no cumplía, después no se arregla."],
      ["No contar las bajas recientes.", "Si alguien se ha ido hace poco, tu plantilla puede no crecer aunque contrates. Algunas ayudas comparan la media de antes y la de después."],
      ["Cambiar la jornada a mitad de camino.", "Reducir horas durante el periodo que hay que mantener puede bajar la ayuda. Avisa antes de tocar el contrato."],
      ["Dar por hecho que se suman todas.", "Una misma contratación no siempre admite dos ayudas a la vez. Hay que elegir la que mejor le va a tu caso."]
    ],
    preguntas: [
      ["¿La persona tiene que vivir en Vitoria-Gasteiz?", "En algunas ayudas municipales se pide estar empadronada en la ciudad; en las de Lanbide lo normal es mirar si está inscrita como demandante de empleo. Lo comprobamos en las bases antes de que elijas."],
      ["¿Vale un contrato a media jornada?", "A menudo sí, a partir de un mínimo de horas, y la ayuda suele ir en proporción a la jornada. El mínimo cambia de una convocatoria a otra."],
      ["Mi empresa está en un polígono de las afueras, ¿cuenta como Vitoria?", "Cuenta el término municipal. Jundiz, Gamarra o Betoño están dentro de Vitoria-Gasteiz. Si tu nave está en otro municipio de Álava, miramos las ayudas de Lanbide y de tu zona."]
    ],
    encaja: (a) => a.necesidad === "contratar" && alava(a),
  },
  {
    slug: "subvenciones-comercio-hosteleria-alava", menu: "Comercio y hostelería", tipo: "digitalizacion", necesidad: "comercio",
    titulo: "Ayudas a comercio y hostelería en Álava | Estorkia",
    descripcion: "Ayudas para tiendas, bares y servicios personales de Álava: reformar el local, renovar equipos o vender por internet, y qué preparar antes.",
    h1: "Subvenciones para *comercio y hostelería* en Álava",
    respuesta: "Si tienes una tienda, un bar o un negocio a pie de calle en Álava, hay ayudas para reformar el local, cambiar el equipamiento y poner al día la caja, la web o la venta por internet. Las convocan el Gobierno Vasco, la Diputación Foral y varios ayuntamientos, y el epígrafe del IAE decide a cuáles puedes ir.",
    bloques: [
      ["Mira primero tu epígrafe", [
        "Dos locales pegados pueden tener derecho a pedir cosas distintas. Una panadería que también sirve cafés, por ejemplo, puede estar dada de alta como comercio, como hostelería o en las dos. Muchas líneas de comercio son solo para venta al por menor y dejan fuera a los bares; otras, sobre todo municipales, abren la puerta a hostelería y a servicios personales como peluquerías o centros de estética.",
        "Busca el número en tu alta de Hacienda antes de hacer planes. Es la primera pregunta que te haremos."
      ]],
      ["Qué se suele renovar", [
        "Escaparates, rótulos, iluminación, mostradores, cámaras frigoríficas, cocinas, terrazas y accesos para personas con movilidad reducida. También el terminal de venta, el programa que controla el almacén, la tienda online y las fotografías de producto.",
        "Lo que casi nunca entra es la mercancía. Las estanterías pueden contar; lo que pones encima, no."
      ]],
      ["Elegir el momento de la obra", [
        "En un negocio abierto al público, cerrar dos semanas se nota. Mucha gente reforma en agosto o en enero y encarga los trabajos con meses de adelanto. Ahí está el riesgo: la fecha buena para cerrar puede no coincidir con la de la ayuda. Si nos cuentas cuándo te viene bien parar, miramos qué convocatorias encajan con ese hueco."
      ]]
    ],
    preparar: ["El alta en el IAE, con todos los epígrafes.", "El contrato de alquiler y, si hace falta, el permiso de la propiedad para la obra.", "Fotos del local tal como está hoy.", "Los presupuestos separados: obra, mobiliario, informática y rotulación.", "La licencia de actividad o la comunicación previa al ayuntamiento."],
    errores: [
      ["Tirar lo viejo sin hacer fotos.", "El antes y el después es la prueba más sencilla de que la reforma se ha hecho. Sin imágenes del principio, es más difícil demostrarlo."],
      ["Un solo presupuesto para todo.", "Si el albañil mete también los muebles y el toldo, luego no se sabe qué parte entra. Pide un desglose."],
      ["Olvidar la licencia.", "Un rótulo o una terraza pueden necesitar autorización municipal. Si no la tienes, el pago de la ayuda se atasca."],
      ["Abrir la web y dejarla vacía.", "En las líneas de venta online suelen mirar que la tienda funcione de verdad: catálogo, cesta y forma de pago."]
    ],
    preguntas: [
      ["Tengo un bar, ¿puedo pedir ayudas de comercio?", "Depende de la convocatoria. Algunas son solo para comercio minorista y otras incluyen hostelería. Con tu epígrafe delante te decimos cuáles están abiertas a tu negocio."],
      ["Estoy de alquiler, ¿puedo pedir ayuda para la reforma?", "Muchas veces sí, siempre que el contrato dure lo suficiente y la propiedad esté de acuerdo con la obra. Revisa cuánto te queda de alquiler antes de invertir."],
      ["¿Y si voy a coger el traspaso de una tienda?", "Lo que pagues por el traspaso no suele contar, pero la reforma y los equipos que compres después pueden entrar. También hay ayudas para quien empieza un negocio."]
    ],
    encaja: (a) => a.necesidad === "comercio" && alava(a),
  },
  {
    slug: "subvenciones-autonomos-alava", menu: "Autónomos", tipo: "inversion", necesidad: "emprender",
    titulo: "Ayudas y subvenciones para autónomos en Álava | Estorkia",
    descripcion: "Qué ayudas pueden pedir los autónomos de Álava, si estás empezando o ya llevas años, y qué papeles tener a mano para no quedarte fuera.",
    h1: "Subvenciones para *autónomos* en Álava",
    respuesta: "Un autónomo de Álava puede pedir muchas de las mismas ayudas que una empresa pequeña, además de algunas pensadas para quien empieza. Lo que decide cuáles son tuyas es la fecha de alta, la actividad y si trabajas solo o con más gente.",
    bloques: [
      ["Si acabas de darte de alta o estás a punto", [
        "Aquí el orden importa más que en ningún otro caso. Hay programas de emprendimiento que piden presentar antes un plan de negocio o pasar por un servicio de apoyo, y otros que solo admiten a quien lleva poco tiempo de alta. Darse de alta con prisa para poder facturar puede cerrarte alguno.",
        "Si todavía no has ido a Hacienda ni a la Seguridad Social, llámanos primero. Es una conversación corta y te evita correr."
      ]],
      ["Si llevas años trabajando por tu cuenta", [
        "Busca por lo que quieres hacer, no por la palabra «autónomo». Una fotógrafa que renueva cámaras, un fontanero que cambia la furgoneta o una traductora que necesita un programa nuevo acaban en ayudas de inversión o de digitalización. En las bases aparecerás como «persona física con actividad económica» o dentro de «microempresas», que es como la administración llama a los negocios más pequeños.",
        "Y si estás pensando en tener ayuda, contratar a tu primera persona abre otra familia de convocatorias."
      ]],
      ["Una sociedad civil o una comunidad de bienes", [
        "Si sois dos autónomos con un negocio a medias, puede que la ayuda la tenga que pedir la comunidad y no cada uno. Hay convocatorias que las admiten expresamente y otras que no las nombran. Trae el contrato privado que firmasteis: a menudo piden saber qué parte lleva cada socio."
      ]]
    ],
    preparar: ["El alta censal y la de autónomos, con sus fechas.", "La última declaración de la renta y los pagos trimestrales del IVA.", "Un certificado o firma digital que funcione: casi todo se presenta por internet.", "Dos o tres frases que expliquen a qué te dedicas y qué quieres cambiar.", "Una cuenta bancaria para la actividad, separada de la de casa."],
    errores: [
      ["Pagar con la tarjeta personal.", "Si el cargo sale de la cuenta familiar, después hay que explicar que era del negocio. Usa siempre la misma cuenta."],
      ["Pedir la factura sin tus datos fiscales.", "Un tique de caja no sirve. La factura tiene que llevar tu nombre, tu NIF y lo que has comprado, bien descrito."],
      ["Mezclar uso particular y profesional.", "Un coche o un móvil que también usas en tu vida diaria suele quedar fuera o contar solo en parte."],
      ["No mirar el buzón electrónico.", "La administración avisa por internet y da pocos días para contestar. Si no lo abres, la solicitud se puede archivar."]
    ],
    preguntas: [
      ["¿Puedo pedir ayudas si tengo la cuota de autónomos reducida?", "Son cosas diferentes: una es una rebaja en la Seguridad Social y la otra una ayuda a tu proyecto. En general se puede, aunque hay que declarar todo lo que recibes. Lo revisamos contigo."],
      ["¿Las subvenciones se declaran en la renta?", "Sí, normalmente hay que incluirlas. Cómo hacerlo depende de para qué fue la ayuda. Coméntalo con tu asesoría en cuanto te la concedan."],
      ["Trabajo desde casa, ¿puedo pedir una ayuda para el despacho?", "Es difícil para la obra, porque es tu vivienda. Los equipos y los programas que usas solo para trabajar tienen más posibilidades, según lo que diga cada convocatoria."]
    ],
    encaja: (a) => alava(a) && (/aut[oó]nom/i.test(a.quien) || a.necesidad === "emprender"),
  },
  {
    slug: "subvenciones-industria-alava", menu: "Industria", tipo: "innovacion", necesidad: "innovar",
    titulo: "Subvenciones para la industria en Álava | Estorkia",
    descripcion: "Ayudas para talleres e industrias de Álava: maquinaria, ahorro de energía, ciberseguridad, datos e I+D. Cómo ordenar tu plan del año para pedirlas.",
    h1: "Subvenciones para la *industria* en Álava",
    respuesta: "Para una industria de Álava hay ayudas durante buena parte del año: maquinaria avanzada, eficiencia energética, ciberseguridad, inteligencia artificial, I+D y salida al exterior. Las convocan SPRI, el EVE, el Gobierno Vasco y la Diputación Foral. El reto no es encontrarlas, sino decidir qué proyecto va a cada una.",
    bloques: [
      ["Un mismo proyecto, varias partes", [
        "Piensa en un taller de mecanizado que instala una célula robotizada. El robot es inversión productiva. Conectarlo al sistema de planificación es digitalización. Proteger esa red es ciberseguridad. Y si para que funcione hay que desarrollar un utillaje que no existe, ahí puede haber investigación.",
        "Presentarlo todo junto en una sola línea suele ser peor idea que separarlo bien. Eso sí: un mismo gasto no puede cobrarse dos veces, y las sumas tienen límites que marcan Europa y cada programa."
      ]],
      ["La energía, con números", [
        "En esta familia mandan los datos. El EVE quiere saber cuánto consumes hoy y cuánto vas a dejar de consumir. Un compresor nuevo, la recuperación de calor de un horno o una bomba de calor se defienden con mediciones, no con el folleto del fabricante. Si nunca has hecho una auditoría energética, puede ser un buen primer paso."
      ]],
      ["Tamaño y grupo de empresas", [
        "Ser pyme no depende solo de tu plantilla. Si otra sociedad tiene una parte importante del capital, se suman sus trabajadores y sus cuentas. Hay talleres de treinta personas que, por su grupo, cuentan como gran empresa. Conviene aclararlo al principio, porque cambia a qué líneas puedes ir y qué parte del proyecto pueden cubrir."
      ]]
    ],
    preparar: ["El plan de inversiones de los próximos dieciocho meses, aunque sea un borrador.", "Las ofertas técnicas de los fabricantes, con modelo y prestaciones.", "El código CNAE y la relación de empresas vinculadas.", "Las cuentas anuales de los dos últimos ejercicios.", "Los consumos por línea o por máquina, si los mides.", "Quién será la persona responsable del proyecto dentro de la fábrica."],
    errores: [
      ["Pagar una señal para reservar la máquina.", "Con plazos de entrega largos es tentador adelantar un dinero. Ese anticipo puede contar como inicio del proyecto y dejarlo fuera."],
      ["Una memoria escrita solo por ingeniería.", "Quien la evalúa no conoce tu proceso. Tiene que entender en la primera página qué problema hay y qué cambia."],
      ["No pedir tres ofertas cuando toca.", "Por encima de ciertos importes, la ley pide comparar proveedores. Si no lo hiciste, ya no se puede reconstruir."],
      ["Perder la pista de los partes de trabajo.", "En I+D, las horas del personal se demuestran con registros firmados cada mes. Rellenarlos al final del año se nota."]
    ],
    preguntas: [
      ["¿Una máquina que tarda ocho meses en llegar puede entrar?", "Puede, si las fechas del programa lo permiten. Miramos el plazo para ejecutar y para pagar, y si se admiten prórrogas, antes de que cierres el pedido."],
      ["¿El renting o el leasing cuentan?", "El leasing con opción de compra se admite en algunas líneas y con condiciones. El renting, bastante menos. Hay que verlo antes de decidir cómo financias el equipo."],
      ["Somos quince, ¿tiene sentido meternos en I+D?", "Si estáis resolviendo algo técnico que nadie os vende hecho, puede tenerlo. También se puede ir de la mano de un centro tecnológico o de un cliente más grande."]
    ],
    encaja: (a) => alava(a) && /industri|pymes y startups con instalaciones productivas/i.test(`${a.quien} ${a.que_financia}`) && !["contratar", "comercio"].includes(a.necesidad),
  },
];

export default paginas.map((p) => ({ ...p, tipoNombre: tipos.find((t) => t.slug === p.tipo).nombre.toLowerCase(), ayudas: convocatorias.destacadas.filter(p.encaja).slice(0, 6) }));
