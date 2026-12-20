// Contrato de GVTerm: lo que guarda en $.state (el registro del Trabajo en segundo plano que no es un subagente y las acciones sobre modelos de IA locales).

export type Trabajo = {
  id: string
  tipo: 'shell' | 'monitor' | 'workflow' | 'programada' | 'desconocido'
  desc: string
  // `ended`: dejó de salir en background_tasks sin que llegase su aviso; no se sabe si bien o mal.
  estado: 'running' | 'completed' | 'failed' | 'killed' | 'scheduled' | 'ended'
  // Cuándo se supo de él y, si ha terminado, cuándo (ms).
  inicio: number
  fin: number | null
  // La llamada venía de un subagente (id), para el «↳ » de la tabla.
  agente?: string
  // Programadas: se repite, cuándo salta (ms) y si viene de ScheduleWakeup.
  repite?: boolean
  salta?: number
  despertar?: boolean
  // T66: la expresión cron (5 campos, hora local) y el desfase fijo del planificador (ms) con el que salta una que se repite.
  cron?: string
  desfase?: number
  // Programada que se repite con `maxAgeMs`: cuándo deja de saltar (ms). Opcional: no cambia el tag del registro.
  caduca?: number
  // Programada que sobrevive a la sesión: `otherOneShots` de CronCreate no la lista.
  durable?: boolean
  // Shell que acaba con la respuesta final de su subagente.
  conAgente?: boolean
  // Ya se avisó de su fin.
  avisado?: boolean
  // Terminada hace más de un rato: sigue en el registro (para un aviso tardío) pero no se pinta.
  oculto?: boolean
}

// T23: la última acción de la sesión (o de un subagente) sobre un Modelo de IA local, una por modelo.
export type AccionIA = {
  servidor: 'ollama' | 'llama.cpp' | 'lm studio'
  modelo: string
  // El prompt si se leyó del comando; si no, el comando.
  desc: string
  // La llamada venía de un subagente (id), para el «↳ » de la tabla.
  agente?: string
  inicio: number
  // Cuándo acabó la llamada en primer plano; null mientras dura.
  fin: number | null
  // Llamada lanzada en segundo plano: el id de su fila del registro; trabaja mientras esa fila siga `running`.
  tarea?: string
}

declare module 'claude-code' {
  interface PluginState {
    gvterm: { trabajos: Shaped<Trabajo[]>; accionesIA: Shaped<AccionIA[]> }
  }
}
