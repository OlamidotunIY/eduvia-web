import { useForm } from '@tanstack/react-form';
import { Check, Loader2, Pencil, Plus, Trash2, X } from 'lucide-react';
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

function normalizeFaqs(
  faqs: OrganizationFaqItemDto[],
): OrganizationFaqItemDto[] {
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
  const [isAdding, setIsAdding] = useState(false);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editQuestion, setEditQuestion] = useState('');
  const [editAnswer, setEditAnswer] = useState('');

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
        setIsAdding(false);
        setEditingIndex(null);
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
      setIsAdding(false);
      setEditingIndex(null);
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

  const handleStartEdit = () => {
    setIsEditing(true);
    setEditingIndex(null);
    setIsAdding(initialFaqs.length === 0);
  };

  const handleCancel = () => {
    form.setFieldValue('faqs', initialFaqs);
    form.setFieldValue('draftQuestion', '');
    form.setFieldValue('draftAnswer', '');
    setIsAdding(false);
    setEditingIndex(null);
    setIsEditing(false);
  };

  const startEditingItem = (index: number, item: OrganizationFaqItemDto) => {
    setIsAdding(false);
    setEditingIndex(index);
    setEditQuestion(item.question);
    setEditAnswer(item.answer);
  };

  const cancelEditingItem = () => {
    setEditingIndex(null);
    setEditQuestion('');
    setEditAnswer('');
  };

  return (
    <MarketplaceFieldCard
      label="Academic FAQs"
      required
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={updateProfile.isPending}
      onStartEdit={handleStartEdit}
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
              <div className="space-y-3">
                {faqsField.state.value.length > 0 ? (
                  <div className="space-y-2.5">
                    {faqsField.state.value.map((faq, index) => {
                      const isItemEditing = editingIndex === index;

                      if (isItemEditing) {
                        const canUpdate =
                          editQuestion.trim().length > 0 &&
                          editAnswer.trim().length > 0;
                        return (
                          <div
                            key={`faq-edit-${index}`}
                            className="rounded-xl border border-primary/40 bg-background p-3.5 space-y-2.5"
                          >
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-semibold uppercase tracking-wide text-primary">
                                Editing FAQ #{index + 1}
                              </span>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={cancelEditingItem}
                                aria-label="Cancel editing FAQ"
                                className="size-6 text-muted-foreground"
                              >
                                <X className="size-3.5" />
                              </Button>
                            </div>
                            <Input
                              value={editQuestion}
                              onChange={(e) => setEditQuestion(e.target.value)}
                              placeholder="Question"
                              className="h-9 text-xs font-medium bg-background"
                            />
                            <Textarea
                              rows={3}
                              value={editAnswer}
                              onChange={(e) => setEditAnswer(e.target.value)}
                              placeholder="Answer"
                              className="text-xs bg-background resize-y"
                            />
                            <div className="flex items-center justify-end gap-2 pt-0.5">
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 text-xs"
                                onClick={cancelEditingItem}
                              >
                                Cancel
                              </Button>
                              <Button
                                type="button"
                                size="sm"
                                disabled={!canUpdate}
                                className="h-7 gap-1 text-xs"
                                onClick={() => {
                                  if (!canUpdate) return;
                                  const next = [...faqsField.state.value];
                                  next[index] = {
                                    question: editQuestion.trim(),
                                    answer: editAnswer.trim(),
                                  };
                                  faqsField.handleChange(next);
                                  cancelEditingItem();
                                }}
                              >
                                <Check className="size-3" />
                                Update FAQ
                              </Button>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={`faq-card-${index}`}
                          className="group rounded-xl border border-border/60 bg-background/80 p-3.5 transition-colors hover:border-border"
                        >
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0 flex-1 space-y-1">
                              <p className="text-xs font-semibold text-foreground leading-snug">
                                {faq.question}
                              </p>
                              <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                                {faq.answer}
                              </p>
                            </div>

                            <div className="flex shrink-0 items-center gap-1">
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => startEditingItem(index, faq)}
                                aria-label="Edit FAQ"
                                className="size-7 text-muted-foreground hover:text-foreground"
                              >
                                <Pencil className="size-3.5" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => {
                                  const remaining = faqsField.state.value.filter(
                                    (_, i) => i !== index,
                                  );
                                  faqsField.handleChange(remaining);
                                  if (remaining.length === 0) {
                                    setIsAdding(true);
                                  }
                                }}
                                aria-label="Remove FAQ"
                                className="size-7 text-muted-foreground hover:text-destructive"
                              >
                                <Trash2 className="size-3.5" />
                              </Button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : null}

                {isAdding ? (
                  <div className="rounded-xl border border-dashed border-border bg-background/60 p-3.5 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-semibold text-foreground">
                        Add a new FAQ
                      </p>
                      {faqsField.state.value.length > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-xs"
                          onClick={() => {
                            form.setFieldValue('draftQuestion', '');
                            form.setFieldValue('draftAnswer', '');
                            setIsAdding(false);
                          }}
                          aria-label="Close new FAQ form"
                          className="size-6 text-muted-foreground"
                        >
                          <X className="size-3.5" />
                        </Button>
                      ) : null}
                    </div>

                    <form.Field name="draftQuestion">
                      {(qField) => (
                        <Input
                          value={qField.state.value}
                          onChange={(e) => qField.handleChange(e.target.value)}
                          placeholder="e.g., What curriculum do you follow?"
                          className="h-9 text-xs bg-background"
                        />
                      )}
                    </form.Field>
                    <form.Field name="draftAnswer">
                      {(aField) => (
                        <Textarea
                          rows={3}
                          value={aField.state.value}
                          onChange={(e) => aField.handleChange(e.target.value)}
                          placeholder="Provide a clear answer for families and students..."
                          className="text-xs bg-background resize-y"
                        />
                      )}
                    </form.Field>
                    <div className="flex items-center justify-end gap-2 pt-0.5">
                      {faqsField.state.value.length > 0 ? (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="h-7 text-xs"
                          onClick={() => {
                            form.setFieldValue('draftQuestion', '');
                            form.setFieldValue('draftAnswer', '');
                            setIsAdding(false);
                          }}
                        >
                          Cancel
                        </Button>
                      ) : null}
                      <Button
                        type="button"
                        variant="secondary"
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
                          setIsAdding(false);
                        }}
                      >
                        <Plus className="size-3" />
                        Add FAQ
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 w-full gap-1.5 border-dashed text-xs text-muted-foreground hover:text-foreground"
                    onClick={() => {
                      cancelEditingItem();
                      setIsAdding(true);
                    }}
                  >
                    <Plus className="size-3.5" />
                    Add another FAQ
                  </Button>
                )}
              </div>
            )}
          </form.Field>

          <div className="flex items-center justify-end pt-1">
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
              Save FAQs
            </Button>
          </div>
        </form>
      ) : initialFaqs.length > 0 ? (
        <div className="space-y-3">
          {initialFaqs.map((faq, index) => (
            <div
              key={`${faq.question}-${index}`}
              className="rounded-xl border border-border/50 bg-background/60 p-3 space-y-1"
            >
              <p className="text-xs font-semibold text-foreground leading-snug">
                {faq.question}
              </p>
              <p className="whitespace-pre-line text-xs leading-relaxed text-muted-foreground">
                {faq.answer}
              </p>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-xs italic text-muted-foreground">
          Add at least one frequently asked question to help families understand
          how your academy works.
        </p>
      )}
    </MarketplaceFieldCard>
  );
}
