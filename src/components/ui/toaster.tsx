import { useToast } from '@/hooks/use-toast'
import { useReduceMotion, useStillAttribute } from '@/lib/motion'
import { Toast, ToastClose, ToastDescription, ToastProvider, ToastTitle, ToastViewport } from '@/components/ui/toast'

export function Toaster() {
  const { toasts } = useToast()
  const reduceMotion = useReduceMotion()
  // Here because the toasts are mounted on every screen, before setup too.
  useStillAttribute()

  return (
    <ToastProvider>
      {toasts.map(({ id, title, description, action, variant, ...props }) => (
        <Toast key={id} variant={variant} motion={reduceMotion ? 'reduced' : 'full'} {...props}>
          <div className="flex min-w-0 flex-1 items-start gap-2.5">
            {variant === 'destructive' && (
              <span className="mt-[0.4375rem] h-2 w-2 shrink-0 rounded-full bg-destructive" aria-hidden="true" />
            )}
            <div className="grid min-w-0 gap-0.5">
              {title && <ToastTitle>{title}</ToastTitle>}
              {description && <ToastDescription>{description}</ToastDescription>}
            </div>
          </div>
          {action}
          <ToastClose />
        </Toast>
      ))}
      <ToastViewport />
    </ToastProvider>
  )
}
