import { useForm } from '@tanstack/react-form';
import { Check, ImagePlus, Loader2, Plus } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { z } from 'zod';
import { extractErrorMessage } from '@/shared/lib/errors';
import { Button } from '@/shared/ui/button';
import { useUpdateOrganizationProfileMutation } from '../../../application';
import { organizationApi } from '../../../infrastructure/rest/organization.api';
import {
  MIN_COVER_HEIGHT,
  MIN_COVER_WIDTH,
  TARGET_COVER_HEIGHT,
  TARGET_COVER_WIDTH,
  processShowcaseImage,
} from './cover-image-utils';
import { MarketplaceFieldCard } from './marketplace-field-card';
import type { RegisterMarketplaceField } from './types';

interface ShowcaseImageCardProps {
  organizationId: string;
  slug?: string | null;
  initialCoverImageUrl: string;
  canEdit: boolean;
  registerField: RegisterMarketplaceField;
  onStatusChange: (status: string | null, error: string | null) => void;
}

const schema = z.object({
  coverImageUrl: z
    .string()
    .min(
      1,
      `Please upload a landscape showcase image (min ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px).`,
    ),
});

export function ShowcaseImageCard({
  organizationId,
  slug,
  initialCoverImageUrl,
  canEdit,
  registerField,
  onStatusChange,
}: ShowcaseImageCardProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const updateProfile = useUpdateOrganizationProfileMutation(
    organizationId,
    slug,
  );

  const form = useForm({
    defaultValues: { coverImageUrl: initialCoverImageUrl },
    validators: { onSubmit: schema },
    onSubmit: async ({ value }) => {
      onStatusChange(null, null);
      try {
        await updateProfile.mutateAsync({
          coverImageUrl: value.coverImageUrl,
        });
        setUploadNote(null);
        setIsEditing(false);
        onStatusChange('Showcase image saved.', null);
      } catch (err) {
        onStatusChange(
          null,
          extractErrorMessage(err, 'Could not save showcase image.'),
        );
      }
    },
  });

  useEffect(() => {
    if (!isEditing) {
      form.setFieldValue('coverImageUrl', initialCoverImageUrl);
    }
  }, [initialCoverImageUrl, isEditing, form]);

  const isDirty = useCallback(() => {
    return form.state.values.coverImageUrl !== initialCoverImageUrl;
  }, [form, initialCoverImageUrl]);

  const saveIfDirty = useCallback(async (): Promise<boolean> => {
    if (!isDirty()) return true;
    const parsed = schema.safeParse(form.state.values);
    if (!parsed.success) {
      setIsEditing(true);
      onStatusChange(
        null,
        `Please upload a landscape showcase image (min ${MIN_COVER_WIDTH}×${MIN_COVER_HEIGHT}px).`,
      );
      return false;
    }
    try {
      await updateProfile.mutateAsync({
        coverImageUrl: parsed.data.coverImageUrl,
      });
      setUploadNote(null);
      setIsEditing(false);
      return true;
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not save showcase image.'),
      );
      return false;
    }
  }, [form, isDirty, onStatusChange, updateProfile]);

  useEffect(() => {
    registerField('coverImageUrl', { isDirty, save: saveIfDirty });
    return () => registerField('coverImageUrl', null);
  }, [registerField, isDirty, saveIfDirty]);

  const handleFileSelected = async (file: File | undefined) => {
    if (!file) return;
    onStatusChange(null, null);
    setIsUploading(true);
    try {
      const processed = await processShowcaseImage(file);
      let finalUrl = processed.dataUrl;

      if (processed.blob) {
        const uploadSpec = await organizationApi.requestShowcaseImageUploadUrl(
          organizationId,
          {
            fileExtension: 'jpg',
            contentType: 'image/jpeg',
          },
        );
        if (uploadSpec.isConfigured) {
          const putResponse = await fetch(uploadSpec.uploadUrl, {
            method: 'PUT',
            headers: { 'Content-Type': 'image/jpeg' },
            body: processed.blob,
          });
          if (!putResponse.ok) {
            throw new Error(
              `Firebase Storage upload failed (HTTP ${putResponse.status}).`,
            );
          }
          finalUrl = uploadSpec.downloadUrl;
        }
      }

      form.setFieldValue('coverImageUrl', finalUrl);
      setUploadNote(
        `Uploaded and formatted (${processed.sourceWidth}×${processed.sourceHeight}px → ${TARGET_COVER_WIDTH}×${TARGET_COVER_HEIGHT}px). Click Save to publish.`,
      );
      setIsEditing(true);
    } catch (err) {
      onStatusChange(
        null,
        extractErrorMessage(err, 'Could not process showcase image.'),
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleCancel = () => {
    form.setFieldValue('coverImageUrl', initialCoverImageUrl);
    setUploadNote(null);
    setIsEditing(false);
  };

  const triggerFilePicker = () => {
    if (!canEdit || isUploading) return;
    fileInputRef.current?.click();
  };

  return (
    <MarketplaceFieldCard
      label="Marketplace Showcase Image"
      required
      isEditing={isEditing}
      canEdit={canEdit}
      isSaving={updateProfile.isPending || isUploading}
      onStartEdit={() => setIsEditing(true)}
      onCancelEdit={handleCancel}
    >
      <input
        ref={fileInputRef}
        type="file"
        accept="image/png,image/jpeg,image/webp"
        className="hidden"
        onChange={(e) => {
          void handleFileSelected(e.target.files?.[0]);
        }}
      />

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          void form.handleSubmit();
        }}
        className="space-y-3"
      >
        <form.Field name="coverImageUrl">
          {(field) => {
            const previewUrl = field.state.value;

            if (previewUrl) {
              return (
                <div className="space-y-2.5">
                  <div className="relative aspect-video w-full overflow-hidden rounded-xl bg-background/60">
                    <img
                      src={previewUrl}
                      alt="Marketplace showcase"
                      className="size-full object-cover"
                    />
                    {isEditing && canEdit ? (
                      <button
                        type="button"
                        onClick={triggerFilePicker}
                        disabled={isUploading}
                        className="absolute inset-0 flex flex-col items-center justify-center gap-1.5 bg-background/70 opacity-0 transition-opacity hover:opacity-100 cursor-pointer"
                      >
                        {isUploading ? (
                          <Loader2 className="size-6 animate-spin text-primary" />
                        ) : (
                          <ImagePlus className="size-6 text-primary" />
                        )}
                        <span className="text-xs font-medium text-foreground">
                          {isUploading ? 'Uploading…' : 'Replace showcase image'}
                        </span>
                      </button>
                    ) : null}
                  </div>
                  {uploadNote ? (
                    <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                      {uploadNote}
                    </p>
                  ) : null}
                </div>
              );
            }

            return (
              <button
                type="button"
                onClick={triggerFilePicker}
                disabled={!canEdit || isUploading}
                className="flex aspect-video w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border/80 bg-background/50 p-6 text-center transition-colors hover:border-primary/60 hover:bg-background/80 cursor-pointer disabled:cursor-not-allowed disabled:opacity-60"
              >
                <div className="grid size-10 place-items-center rounded-full bg-secondary text-muted-foreground">
                  {isUploading ? (
                    <Loader2 className="size-5 animate-spin text-primary" />
                  ) : (
                    <Plus className="size-5" />
                  )}
                </div>
                <div className="text-sm font-medium text-foreground">
                  {isUploading
                    ? 'Uploading showcase image…'
                    : 'No showcase image uploaded yet'}
                </div>
                <p className="text-xs text-muted-foreground">
                  Click to upload a landscape image (min {MIN_COVER_WIDTH}×
                  {MIN_COVER_HEIGHT}px, PNG/JPG/WebP)
                </p>
              </button>
            );
          }}
        </form.Field>

        {isEditing ? (
          <div className="flex flex-wrap items-center justify-end gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={triggerFilePicker}
              disabled={isUploading}
              className="gap-1.5"
            >
              <ImagePlus className="size-3.5" />
              Choose Image
            </Button>
            <Button
              type="submit"
              size="sm"
              disabled={updateProfile.isPending || isUploading}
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
        ) : null}
      </form>
    </MarketplaceFieldCard>
  );
}
