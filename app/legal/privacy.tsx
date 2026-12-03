import { LegalPage } from '@/components/LegalPage';

export default function PrivacyScreen() {
  return (
    <LegalPage
      title="Privacidad"
      sections={[
        {
          title: 'Lugares y calificaciones',
          body: 'Los nombres, direcciones y calificaciones de Google son proporcionados por Google Maps. Las reseñas de Cerca de Mí se guardan por separado en Supabase: incluyen tu identificador de cuenta, nombre público, estrellas, comentario y fechas. El nombre público aparece junto a tus reseñas; tu correo y contraseña no se publican en la comunidad. Puedes editar y eliminar tus propias reseñas desde el detalle del lugar.',
        },
        {
          title: 'Tu cuenta y el acceso',
          body: 'Clerk gestiona el correo, las credenciales y las sesiones de la cuenta, incluida la verificación del correo y la recuperación de contraseña. La app envía esos datos a Clerk para completar el acceso. En Android el token de sesión se conserva en el almacenamiento seguro del dispositivo; en web lo administra el SDK de Clerk. Al cerrar sesión se retiran de la app la ubicación y los resultados temporales. Cerrar sesión no elimina la cuenta.',
          links: [{ label: 'Privacidad de Clerk', url: 'https://clerk.com/legal/privacy' }],
        },
        {
          title: 'Permiso de ubicación',
          body: 'El permiso se solicita al pulsar el botón de ubicación. Al buscar, las coordenadas se envían a una función en Supabase y a Google Maps para obtener lugares cercanos. Al abrir el mapa web o Android, Google recibe la información necesaria para mostrar la zona. La app mantiene la ubicación y los resultados solo en memoria durante la sesión, sin seguimiento en segundo plano. Puedes borrarlos desde Mi perfil.',
        },
        {
          title: 'Servicios y comentarios',
          body: 'Supabase aloja la búsqueda, los contadores de consultas, los perfiles y las reseñas de nuestra comunidad. Para relacionar las reseñas con los lugares se conserva únicamente el identificador del lugar de Google. Nuestro código no almacena coordenadas, nombres de establecimientos ni respuestas de Google en la base de datos o en registros propios. Los proveedores pueden conservar registros técnicos de conexión conforme a sus políticas. Abrir Google Maps o el canal de comentarios lleva a un servicio externo.',
          links: [
            {
              label: 'Política de Privacidad de Google',
              url: 'https://policies.google.com/privacy',
            },
            { label: 'Privacidad de Supabase', url: 'https://supabase.com/privacy' },
          ],
        },
      ]}
    />
  );
}
