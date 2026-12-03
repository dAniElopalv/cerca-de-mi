import { LegalPage } from '@/components/LegalPage';

export default function TermsScreen() {
  return (
    <LegalPage
      title="Condiciones de uso"
      sections={[
        {
          title: 'Qué puedes hacer',
          body: 'Cerca de Mí permite buscar lugares reales por categoría con Google Maps, crear una cuenta o iniciar sesión con Clerk y publicar, editar o eliminar una reseña propia por lugar. También puedes explorar y leer opiniones como invitado.',
        },
        {
          title: 'Fuentes de información',
          body: 'Los datos y calificaciones de Google Maps se identifican por su atribución. Las opiniones de Cerca de Mí pertenecen a sus autores y aparecen por separado. El orden recomendado utiliza las calificaciones de nuestra comunidad cuando existen; en los demás lugares utiliza las de Google Maps. Comprueba directamente con el establecimiento horarios, disponibilidad y dirección antes de desplazarte. Las distancias son en línea recta. Google Maps tiene sus propias condiciones adicionales y política de privacidad.',
          links: [
            {
              label: 'Condiciones adicionales de Google Maps',
              url: 'https://maps.google.com/help/terms_maps/',
            },
            {
              label: 'Política de Privacidad de Google',
              url: 'https://policies.google.com/privacy',
            },
          ],
        },
        {
          title: 'Disponibilidad del servicio',
          body: 'El servicio puede cambiar o tener interrupciones temporales. La búsqueda tiene límites compartidos de consultas y puede detenerse al agotarlos. Buscar no crea una cuenta.',
        },
        {
          title: 'Siguientes versiones',
          body: 'Antes de distribuir la beta se completarán la identidad y contacto del responsable, los términos de uso, la privacidad y las reglas de la comunidad. Esta pantalla todavía no constituye los términos finales del servicio.',
        },
      ]}
    />
  );
}
