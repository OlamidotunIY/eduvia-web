import { useMutation } from '@tanstack/react-query'
import type { ChangePasswordDto } from '@/shared/api/generated'
import { authRepository } from '../../infrastructure'

export function useChangePasswordMutation() {
  return useMutation({
    mutationFn: (input: ChangePasswordDto) => authRepository.changePassword(input),
  })
}
