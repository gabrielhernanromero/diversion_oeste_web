/**
 * Testimonios reales de clientes. Está vacío a propósito: no se inventan reseñas.
 * Cuando el cliente pase testimonios (con permiso para publicarlos), se cargan acá y la
 * sección aparece sola en el Home. Si no hay ninguno, no se muestra nada.
 *
 * Ejemplo de carga:
 * { quote: "Texto tal cual lo escribió el cliente", author: "Nombre o inicial", event: "Cumpleaños de 6", locality: "Castelar" }
 */
export type Testimonial = {
  quote: string;
  author: string;
  event?: string;
  locality?: string;
};

export const testimonials: Testimonial[] = [];
