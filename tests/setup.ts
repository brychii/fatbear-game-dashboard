// Adds readable checks for page elements, such as toBeDisabled() and toHaveTextContent().
import '@testing-library/jest-dom/vitest'

import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// Clear the page between tests, so one test's output can't satisfy the next.
afterEach(() => cleanup())
