import { Component, OnInit } from '@angular/core';
import {SearchableOptions} from '../../../../shared/searchable-options';
import {AbstractComponent} from '../../../../shared/abstract-component';
import {UntypedFormControl, UntypedFormGroup, Validators} from '@angular/forms';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router} from '@angular/router';
import {LoggedUser} from '../../../../shared/logged-user';
import {UsecaseList} from '../../../../usecase-list';
import {ResourceLink} from '../../../../shared/resource-link';
import {SupplierService} from '../../../../services/supplier.service';
import {Supplier} from '../../../../entities/supplier';
import {Suppliertype} from '../../../../entities/suppliertype';
import {SuppliertypeService} from '../../../../services/suppliertype.service';

@Component({
  selector: 'app-supplier-form',
  templateUrl: './supplier-form.component.html',
  styleUrls: ['./supplier-form.component.scss']
})
export class SupplierFormComponent extends AbstractComponent implements OnInit {

  suppliertypes = SearchableOptions.fromList<Suppliertype>(() => this.suppliertypeService.getAll());

  form = new UntypedFormGroup({
    description: new UntypedFormControl(null, [
      Validators.maxLength(65536),
    ]),
    name: new UntypedFormControl(null, [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(255),
    ]),
    logo: new UntypedFormControl(),
    contact1: new UntypedFormControl(null, [
      Validators.required,
      Validators.minLength(10),
      Validators.maxLength(10),
      Validators.pattern('^([0][0-9]{9})$'),
    ]),
    contact2: new UntypedFormControl(null, [
      Validators.minLength(10),
      Validators.maxLength(10),
      Validators.pattern('^([0][0-9]{9})$'),
    ]),
    address: new UntypedFormControl(null, [
      Validators.required,
      Validators.minLength(4),
      Validators.maxLength(65535),
    ]),
    email: new UntypedFormControl(null, [
      Validators.minLength(5),
      Validators.maxLength(255),
      Validators.pattern('^[\\w-\\.]+@([\\w-]+\\.)+[\\w-]{2,4}$'),
    ]),
    fax: new UntypedFormControl(null, [
      Validators.minLength(5),
      Validators.maxLength(255),
      Validators.pattern('^([0][0-9]{9})$'),
    ]),
    suppliertype: new UntypedFormControl(null, [
      Validators.required,
    ]),
  });


  get descriptionField(): UntypedFormControl {
    return this.form.controls.description as UntypedFormControl;
  }

  get nameField(): UntypedFormControl {
    return this.form.controls.name as UntypedFormControl;
  }

  get logoField(): UntypedFormControl {
    return this.form.controls.logo as UntypedFormControl;
  }

  get contact1Field(): UntypedFormControl {
    return this.form.controls.contact1 as UntypedFormControl;
  }

  get contact2Field(): UntypedFormControl {
    return this.form.controls.contact2 as UntypedFormControl;
  }

  get addressField(): UntypedFormControl {
    return this.form.controls.address as UntypedFormControl;
  }

  get emailField(): UntypedFormControl {
    return this.form.controls.email as UntypedFormControl;
  }

  get faxField(): UntypedFormControl {
    return this.form.controls.fax as UntypedFormControl;
  }

  get suppliertypeField(): UntypedFormControl {
    return this.form.controls.suppliertype as UntypedFormControl;
  }

  constructor(
    private supplierService: SupplierService,
    private snackBar: MatSnackBar,
    private router: Router,
    private suppliertypeService: SuppliertypeService,
  ) {
    super();
  }

  ngOnInit(): void {
    this.loadData();
    this.refreshData();
  }

  async loadData(): Promise<any>{

    this.updatePrivileges();
    if (!this.privilege.add) { return; }

    this.suppliertypes.init().catch((e) => {
      console.log(e);
      this.snackBar.open('Something is wrong', null, {duration: 2000});
    });
  }

  updatePrivileges(): any {
    this.privilege.add = LoggedUser.can(UsecaseList.ADD_SUPPLIER);
    this.privilege.showAll = LoggedUser.can(UsecaseList.SHOW_ALL_SUPPLIERS);
    this.privilege.showOne = LoggedUser.can(UsecaseList.SHOW_SUPPLIER_DETAILS);
    this.privilege.delete = LoggedUser.can(UsecaseList.DELETE_SUPPLIER);
    this.privilege.update = LoggedUser.can(UsecaseList.UPDATE_SUPPLIER);
  }

  async submit(): Promise<void> {

    this.logoField.updateValueAndValidity();
    this.logoField.markAsTouched();
    if (this.form.invalid) { return; }

    const supplier: Supplier = new Supplier();
    supplier.description = this.descriptionField.value;
    supplier.name = this.nameField.value;
    const logoIds = this.logoField.value;
    if (logoIds && logoIds.length > 0){
      supplier.logo = logoIds[0];
    }else{
      supplier.logo = null;
    }
    supplier.contact1 = this.contact1Field.value;
    supplier.contact2 = this.contact2Field.value;
    supplier.address = this.addressField.value;
    supplier.email = this.emailField.value;
    supplier.fax = this.faxField.value;
    supplier.suppliertype = this.suppliertypeField.value;
    try{
      const resourceLink: ResourceLink = await this.supplierService.add(supplier);
      if (this.privilege.showOne) {
        await this.router.navigateByUrl('/suppliers/' + resourceLink.id);
      } else {
        this.form.reset();
        this.snackBar.open('Successfully saved', null, {duration: 2000});
      }
    }catch (e) {
      switch (e.status) {
        case 401: break;
        case 403: this.snackBar.open(e.error.message, null, {duration: 2000}); break;
        case 400:
          const msg = JSON.parse(e.error.message);
          let knownError = false;
          if (msg.description) { this.descriptionField.setErrors({server: msg.description}); knownError = true; }
          if (msg.name) { this.nameField.setErrors({server: msg.name}); knownError = true; }
          if (msg.contact1) { this.contact1Field.setErrors({server: msg.contact1}); knownError = true; }
          if (msg.contact2) { this.contact2Field.setErrors({server: msg.contact2}); knownError = true; }
          if (msg.address) { this.addressField.setErrors({server: msg.address}); knownError = true; }
          if (msg.email) { this.emailField.setErrors({server: msg.email}); knownError = true; }
          if (msg.fax) { this.faxField.setErrors({server: msg.fax}); knownError = true; }
          if (msg.suppliertype) { this.suppliertypeField.setErrors({server: msg.suppliertype}); knownError = true; }
          if (!knownError) {
            this.snackBar.open('Validation Error', null, {duration: 2000});
          }
          break;
        default:
          this.snackBar.open('Something is wrong', null, {duration: 2000});
      }
    }

  }
}
