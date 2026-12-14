import type { RouteObject } from "react-router-dom";
import { GuestGuard } from "@/app/guard";
import { AuthLayout } from "@/app/shell";
import {
  AuthCallbackPage,
  ForgotPasswordPage,
  LoginPage,
  SignupPage,
  VerifyEmailPage,
} from "@/features/authentication";
import { APP_ROUTES } from "@/shared/constant/routes.constants";

export const authRoutes: RouteObject[] = [
  {
    element: (
      <GuestGuard>
        <AuthLayout />
      </GuestGuard>
    ),
    children: [
      { path: APP_ROUTES.HOME, element: <LoginPage /> },
      { path: APP_ROUTES.LOGIN, element: <LoginPage /> },
      { path: APP_ROUTES.SIGNUP, element: <SignupPage /> },
      { path: APP_ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
      { path: APP_ROUTES.VERIFY_EMAIL, element: <VerifyEmailPage /> },
      { path: APP_ROUTES.AUTH_CALLBACK, element: <AuthCallbackPage /> },
      { path: APP_ROUTES.CALLBACK, element: <AuthCallbackPage /> },
    ],
  },
];
