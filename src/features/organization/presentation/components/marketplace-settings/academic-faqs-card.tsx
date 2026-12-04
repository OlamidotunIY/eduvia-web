import { useForm } from '@tanstack/react-form';
import { Check, Loader2, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import type { OrganizationFaqItemDto } from '@/shared/api/generated';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { Input } from '@/shared/ui/input';
import { Textarea } from '@/shared/ui/textarea';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface AcademicFaqsCardProps {
  organizationId: string;
  slug?: string | null;
  initialFaqs: OrganizationFaqItemDto[];
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

function normalizeFaqs(faqs: OrganizationFaqItemDto[]): OrganizationFaqItemDto[] {
  return faqs
    .map((item) => ({
      question: item.question.trim(),
      answer: item.answer.trim(),
    }))
    .filter((item) => item.question.length > 0 && item.answer.length > 0);
}

export function AcademicFaqsCard({
  organizationId,
  slug,
  initialFaqs,
  canEdit,
  registerField,
  onStatusChange,
}: AcademicFaqsCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: {
      faqs: initialFaqs as OrganizationFaqItemDto[],
      draftQuestion: '',
      draftAnswer: '',
    },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      const nextFaqs = [...value.faqs];
      if (value.draftQuestion.trim() && value.draftAnswer.trim()) {
        nextFaqs.push({
          question: value.draftQuestion.trim(),
          answer: value.draftAnswer.trim(),
        });
      }
      const cleaned = normalizeFaqs(nextFaqs);
      try {
        await updateProfile.mutateAsync({ marketplaceFaqs: cleaned });
        form.setFieldValue('faqs', cleaned);
        form.setFieldValue('draftQuestion', '');
        form.setFieldValue('draftAnswer', '');
        setIsEditing(false);
        onStatusChange('Academic FAQs saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save academic FAQs.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('faqs', initialFaqs);
      form.setFieldValue('draftQuestion', '');
      form.setFieldValue('draftAnswer', '');
    }
  }, [initialFaqs, isEditing, form]);

  const isDirty = useCallback(() => {
    const vals = form.state.values;
    if (vals.draftQuestion.trim() || vals.draftAnswer.trim()) return true;
    const current = JSON.stringify(normalizeFaqs(vals.faqs));
    const saved = JSON.stringify(normalizeFaqs(initialFaqs));
    return current !== saved;
  }, [form, initialFaqs]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const vals = form.state.values;
    const nextFaqs = [...vals.faqs];
    if (vals.draftQuestion.trim() && vals.draftAnswer.trim()) {
      nextFaqs.push({
        question: vals.draftQuestion.trim(),
        answer: vals.draftAnswer.trim(),
      });
    }
    const cleaned = normalizeFaqs(nextFaqs);
    try {
      await updateProfile.mutateAsync({ marketplaceFaqs: cleaned });
      form.setFieldValue('faqs', cleaned);
      form.setFieldValue('draftQuestion', '');
      form.setFieldValue('draftAnswer', '');
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save academic FAQs.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('marketplaceFaqs', { isDirty, save: saveIfDirty });
    return () => registerField('marketplaceFaqs', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleCancel = () => {
    form.setFieldValue('faqs', initialFaqs);
    form.setFieldValue('draftQuestion', '');
    form.setFieldValue('draftAnswer', '');
    setIsEditing(false);
  };

  return (
    <MarketplaceFieldCard
      label="Academic FAQs"
      required
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={updateProfile.isPending}
      onStartEdit={() => setIsEditing(true)}
      onCancelEdit={handleCancel}
    >
      {isEditing ? (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            void form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="faqs">
            {(faqsField) => (
              <div className="space-y-2.5">
                {faqsField.state.value.map((faq, index) => (
                  <div
                    key={`${faq.question}-${index}`}
                    className="rounded-xl bg-background/80 p-3 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <Input
                        value={faq.question}
                        onChange={(e) => {
                          const next = [...faqsField.state.value];
                          next[index] = { ...next[index], question: e.target.value };
                          faqsField.handleChange(next);
                        }}
                        placeholder="Question"
                        className="h-8 text-xs font-medium bg-background"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-xs"
                        onClick={() => {
                          faqsField.handleChange(
                            faqsField.state.value.filter((_, i) => i !== index),
                          );
                        }}
                        aria-label="Remove FAQ"
                        className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </Button>
                    </div>
                    <Textarea
                      rows={2}
                      value={faq.answer}
                      onChange={(e) => {
                        const next = [...faqsField.state.value];
                        next[index] = { ...next[index], answer: e.target.value };
                        faqsField.handleChange(next);
                      }}
                      placeholder="Answer"
                      className="text-xs bg-background"
                    />
                  </div>
                ))}

                <div className="rounded-xl bg-background/60 p-3 space-y-2">
                  <p className="text-[11px] font-medium text-muted-foreground">
                    Add a new FAQ
                  </p>
                  <form.Field name="draftQuestion">
                    {(qField) => (
                      <Input
                        value={qField.state.value}
                        onChange={(e) => qField.handleChange(e.target.value)}
                        placeholder="e.g., What curriculum do you follow?"
                        className="h-8 text-xs bg-background"
                      />
                    )}
                  </form.Field>
                  <form.Field name="draftAnswer">
                    {(aField) => (
                      <Textarea
                        rows={2}
                        value={aField.state.value}
                        onChange={(e) => aField.handleChange(e.target.value)}
                        placeholder="Provide a clear answer for families and students..."
                        className="text-xs bg-background"
                      />
                    )}
                  </form.Field>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-7 gap-1 text-xs"
                    onClick={() => {
                      const q = form.state.values.draftQuestion.trim();
                      const a = form.state.values.draftAnswer.trim();
                      if (!q || !a) return;
                      faqsField.handleChange([
                        ...faqsField.state.value,
                        { question: q, answer: a },
                      ]);
                      form.setFieldValue('draftQuestion', '');
                      form.setFieldValue('draftAnswer', '');
                    }}
                  >
                    <Plus className="size-3" />
                    Add FAQ
                  </Button>
                </div>
              </div>
            )}
          </form.Field>

          <div className="flex items-center justify-end">
            <Button
              type="submit"
              size="sm"
              disabled={updateProfile.isPending}
              className="gap-1.5"
            >
              {updateProfile.isPending ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <Check className="size-3.5" />
              )}
              Save
            </Button>
          </div>
        </form>
      ) : initialFaqs.length > 0 ? (
        <div className="space-y-3">
          {initialFaqs.map((faq, idx) => (
            <div
              key={`${faq.question}-${idx}`}
              className="rounded-xl bg-background/60 p-3"
            >
              <p className="text-xs font-semibold text-foreground">
                {faq.question}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-sm italic text-muted-foreground">
          No academic FAQs added yet.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
