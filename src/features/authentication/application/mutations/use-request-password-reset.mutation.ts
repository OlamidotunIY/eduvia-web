import { useMutation } from '@tanstack/react-query'
import { authRepository } from '../../infrastructure'

export function useRequestPasswordResetMutation() {
  return useMutation({
    mutationFn: (email: string) => authRepository.requestPasswordReset(email),
  })
}
