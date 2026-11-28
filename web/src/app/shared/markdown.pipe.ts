import { Pipe, PipeTransform } from '@angular/core';
import { marked } from 'marked';

/**
 * Renders markdown to HTML. The result is bound via [innerHTML], which Angular sanitizes on its
 * own (strips script tags, event handler attributes, etc.) - no bypassSecurityTrustHtml here.
 */
@Pipe({ name: 'markdown' })
export class MarkdownPipe implements PipeTransform {
  transform(value: string | null | undefined): string {
    if (!value) return '';
    return marked.parse(value, { async: false }) as string;
  }
}
