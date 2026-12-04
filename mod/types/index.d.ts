// Contrato de GVTerm: lo que guarda en $.state (el registro del Trabajo en segundo plano que no es un subagente).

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
  // Shell que acaba con la respuesta final de su subagente.
  conAgente?: boolean
  // Ya se avisó de su fin.
  avisado?: boolean
  // Terminada hace más de un rato: sigue en el registro (para un aviso tardío) pero no se pinta.
  oculto?: boolean
}

declare module 'claude-code' {
  interface PluginState {
    gvterm: { trabajos: Shaped<Trabajo[]> }
  }
}
