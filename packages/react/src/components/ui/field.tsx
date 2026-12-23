"use client"

import { useId, useMemo } from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { CheckIcon } from "lucide-react"
import { cn } from "../../lib/cn"

import { Icon } from "./icon"

import { Input } from "./input"
import { Label } from "./label"
import { Separator } from "./separator"
import { Textarea } from "./textarea"

function FieldSet({ className, ...props }: React.ComponentProps<"fieldset">) {
  return (
    <fieldset
      data-slot="field-set"
      className={cn(
        "flex flex-col gap-field has-[>[data-slot=checkbox-group]]:gap-4 has-[>[data-slot=radio-group]]:gap-4",
        className
      )}
      {...props}
    />
  )
}

function FieldLegend({
  className,
  variant = "legend",
  ...props
}: React.ComponentProps<"legend"> & { variant?: "legend" | "label" }) {
  return (
    <legend
      data-slot="field-legend"
      data-variant={variant}
      className={cn(
        "mb-2 type-label text-fg-primary data-[variant=legend]:type-body data-[variant=legend]:font-medium",
        className
      )}
      {...props}
    />
  )
}

function FieldGroup({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-group"
      className={cn(
        "group/field-group @container/field-group flex w-full flex-col gap-field data-[slot=checkbox-group]:gap-6 *:data-[slot=field-group]:gap-field",
        className
      )}
      {...props}
    />
  )
}

const fieldVariants = cva(
  "group/field flex w-full gap-label data-[invalid=true]:text-destructive",
  {
    variants: {
      orientation: {
        vertical: "flex-col *:w-full [&>.sr-only]:w-auto",
        horizontal:
          "flex-row items-center has-[>[data-slot=field-content]]:items-start has-[>[data-slot=checkbox]]:items-start has-[>[data-slot=radio-group-item]]:items-start *:data-[slot=field-label]:flex-auto",
        responsive:
          "flex-col *:w-full @md/field-group:flex-row @md/field-group:items-center @md/field-group:*:w-auto @md/field-group:has-[>[data-slot=field-content]]:items-start @md/field-group:*:data-[slot=field-label]:flex-auto [&>.sr-only]:w-auto",
      },
    },
    defaultVariants: {
      orientation: "vertical",
    },
  }
)

function Field({
  className,
  orientation = "vertical",
  ...props
}: React.ComponentProps<"div"> & VariantProps<typeof fieldVariants>) {
  return (
    <div
      role="group"
      data-slot="field"
      data-orientation={orientation}
      className={cn(fieldVariants({ orientation }), className)}
      {...props}
    />
  )
}

function FieldContent({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-content"
      className={cn(
        "group/field-content flex flex-1 flex-col gap-2",
        className
      )}
      {...props}
    />
  )
}

function FieldLabel({
  className,
  ...props
}: React.ComponentProps<typeof Label>) {
  return (
    <Label
      data-slot="field-label"
      className={cn(
        "group/field-label peer/field-label flex w-fit gap-2 group-data-[disabled=true]/field:opacity-disabled has-data-checked:border-primary has-data-checked:bg-surface-selected has-[>[data-slot=field]]:rounded-card has-[>[data-slot=field]]:border has-[>[data-slot=field]]:not-has-data-checked:border-line-primary has-[>[data-slot=field]]:motion-state has-[>[data-slot=field]]:not-has-[:disabled,[data-disabled]]:hover:bg-surface-hover *:data-[slot=field]:p-4",
        "has-[>[data-slot=field]]:w-full has-[>[data-slot=field]]:flex-col",
        className
      )}
      {...props}
    />
  )
}

function FieldTitle({ className, ...props }: React.ComponentProps<"div">) {
  return (
    <div
      data-slot="field-label"
      className={cn(
        "flex w-fit items-center gap-2 type-label group-data-[disabled=true]/field:opacity-disabled",
        className
      )}
      {...props}
    />
  )
}

function FieldDescription({ className, ...props }: React.ComponentProps<"p">) {
  return (
    <p
      data-slot="field-description"
      className={cn(
        "text-start type-tip text-fg-tertiary group-has-data-horizontal/field:text-balance",
        "[&>a]:underline [&>a]:underline-offset-4 [&>a:hover]:text-primary",
        className
      )}
      {...props}
    />
  )
}

function FieldSeparator({
  children,
  className,
  ...props
}: React.ComponentProps<"div"> & {
  children?: React.ReactNode
}) {
  return (
    <div
      data-slot="field-separator"
      data-content={!!children}
      className={cn(
        "relative -my-2 h-6 type-body-sm group-data-[variant=outline]/field-group:-mb-2",
        className
      )}
      {...props}
    >
      <Separator className="absolute inset-0 top-1/2" />
      {children && (
        <span
          className="relative mx-auto block w-fit bg-surface-base px-2 text-fg-secondary"
          data-slot="field-separator-content"
        >
          {children}
        </span>
      )}
    </div>
  )
}

// The outcome of a field (section 10, "Micro-motion"). An error is announced (role="alert") and fades in as the control's
// aria-invalid shakes it; a success is announced politely (role="status") with a check that draws on from the inline start.
function FieldError({
  className,
  children,
  errors,
  ...props
}: React.ComponentProps<"div"> & {
  errors?: Array<{ message?: string } | undefined>
}) {
  const content = useMemo(() => {
    if (children) {
      return children
    }

    if (!errors?.length) {
      return null
    }

    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]

    if (uniqueErrors?.length == 1) {
      return uniqueErrors[0]?.message
    }

    return (
      <ul data-slot="field-error-list" className="ms-4 flex list-disc flex-col gap-2">
        {uniqueErrors.map(
          (error, index) =>
            error?.message && <li key={index}>{error.message}</li>
        )}
      </ul>
    )
  }, [children, errors])

  if (!content) {
    return null
  }

  return (
    <div
      role="alert"
      data-slot="field-error"
      className={cn("type-body-sm text-destructive motion-state starting:opacity-0", className)}
      {...props}
    >
      {content}
    </div>
  )
}

/** What went right with a field ("Username available", "Saved"): announced, with a check that draws on. Nothing when empty. */
function FieldSuccess({ className, children, ...props }: React.ComponentProps<"div">) {
  if (children === undefined || children === null || children === false || children === "") return null
  return (
    <div
      role="status"
      data-slot="field-success"
      className={cn("flex items-center gap-2 type-body-sm text-fg-secondary motion-state starting:opacity-0", className)}
      {...props}
    >
      <Icon icon={CheckIcon} size={16} aria-hidden="true" data-slot="field-success-mark" className="text-success motion-draw starting:draw-start" />
      <span data-slot="field-success-text">{children}</span>
    </div>
  )
}

type TextFieldProps = Omit<React.ComponentProps<"input">, "placeholder" | "children"> & {
  /** What the field is. Always visible. */
  label: string
  /** A realistic example, shown while the field is empty. */
  placeholder: string
  /** One short sentence: what is accepted, or why it is asked. */
  tip: string
  /** What is wrong with the answer. The tip stays, so the way to fix it stays too. */
  error?: string
  /** Several lines instead of one. */
  multiline?: boolean
}

/**
 * The field to reach for first: a label, an example and a tip, all required, connected for assistive technology
 * (docs/visual-system.md section 9a). Compose the parts above only when a field needs another shape.
 */
function TextField({ label, placeholder, tip, error, multiline = false, id, className, "aria-describedby": describedBy, ...props }: TextFieldProps) {
  const uid = useId()
  const fieldId = id ?? uid
  const common = {
    id: fieldId,
    placeholder,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": [describedBy, `${fieldId}-tip`, error ? `${fieldId}-error` : ""].filter(Boolean).join(" "),
  }
  return (
    <Field data-invalid={error ? true : undefined} className={className}>
      <FieldLabel htmlFor={fieldId}>{label}</FieldLabel>
      {multiline ? <Textarea {...(props as React.ComponentProps<"textarea">)} {...common} /> : <Input {...props} {...common} />}
      <FieldDescription id={`${fieldId}-tip`}>{tip}</FieldDescription>
      <FieldError id={`${fieldId}-error`}>{error}</FieldError>
    </Field>
  )
}

export type { TextFieldProps }
export {
  Field,
  TextField,
  FieldLabel,
  FieldDescription,
  FieldError,
  FieldSuccess,
  FieldGroup,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldContent,
  FieldTitle,
}
