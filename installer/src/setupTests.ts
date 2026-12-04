import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Sin `globals`, testing-library no se limpia sola: desmonta lo renderizado tras cada test.
afterEach(cleanup)
