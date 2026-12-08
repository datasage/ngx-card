import { Directive, ElementRef, HostBinding, inject, OnInit } from '@angular/core';
import { uniqueId } from './util';

@Directive()
export abstract class NgxCardFieldTemplate implements OnInit {
  elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  // The static `name` attribute from the template, as @Attribute('name')
  // read it: Angular sets static attributes on the element before it
  // creates the element's directives. (inject(HostAttributeToken) would
  // need Angular 17.3.)
  @HostBinding('name') name: string = this.elementRef.nativeElement.getAttribute('name') ?? '';

  protected abstract readonly prefix: string;

  ngOnInit(): void {
    if (!this.name) {
      this.name = uniqueId(this.prefix);
    }
  }
}

@Directive({ selector: '[ngxCardNumber],[card-number]', standalone: true })
export class NgxCardNumberTemplate extends NgxCardFieldTemplate {
  protected readonly prefix = 'number';
}

@Directive({ selector: '[ngxCardName],[card-name]', standalone: true })
export class NgxCardNameTemplate extends NgxCardFieldTemplate {
  protected readonly prefix = 'name';
}

@Directive({ selector: '[ngxCardExpiry],[card-expiry]', standalone: true })
export class NgxCardExpiryTemplate extends NgxCardFieldTemplate {
  protected readonly prefix = 'expiry';
}

@Directive({ selector: '[ngxCardCvc],[card-cvc]', standalone: true })
export class NgxCardCvcTemplate extends NgxCardFieldTemplate {
  protected readonly prefix = 'cvc';
}
