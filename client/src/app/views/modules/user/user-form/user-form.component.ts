import {Component, OnInit} from '@angular/core';
import {UntypedFormControl, UntypedFormGroup, Validators} from '@angular/forms';
import {MatSnackBar} from '@angular/material/snack-bar';
import {Router} from '@angular/router';
import {LoggedUser} from '../../../../shared/logged-user';
import {UsecaseList} from '../../../../usecase-list';
import {ResourceLink} from '../../../../shared/resource-link';
import {AbstractComponent} from '../../../../shared/abstract-component';
import {User} from '../../../../entities/user';
import {strongPassword} from '../../../../shared/validators/strong-password-validator';
import {mustMatch} from '../../../../shared/validators/must-match-validator';
import {UserService} from '../../../../services/user.service';
import {Role} from '../../../../entities/role';
import {RoleService} from '../../../../services/role.service';
import {PasswordGenerator} from '../../../../shared/password-generator';
import {Employee} from '../../../../entities/employee';
import {SearchableOptions} from '../../../../shared/searchable-options';

@Component({
  selector: 'app-user-form',
  templateUrl: './user-form.component.html',
  styleUrls: ['./user-form.component.scss']
})
export class UserFormComponent extends AbstractComponent implements OnInit {
  passwordHide = true;
  passwordConfirmHide = true;

  employees = new SearchableOptions<Employee>(
    (pageRequest) => this.userService.getAllNonUserEmployees(pageRequest));

  roles = new SearchableOptions<Role>(
    (pageRequest) => this.roleService.getAllBasic(pageRequest));

  form = new UntypedFormGroup({
    employee: new UntypedFormControl(),
    password: new UntypedFormControl('', [
      Validators.required,
      Validators.minLength(8),
      Validators.maxLength(25),
      strongPassword(8, 25, 8)
    ]),
    passwordConfirm: new UntypedFormControl('', [
      Validators.required
    ]),
    photo: new UntypedFormControl(),
    roles: new UntypedFormControl()
  }, [mustMatch('password', 'passwordConfirm')]);

  get employeeField(): UntypedFormControl{
    return this.form.controls.employee as UntypedFormControl;
  }

  get passwordField(): UntypedFormControl{
    return this.form.controls.password as UntypedFormControl;
  }

  get passwordConfirmField(): UntypedFormControl{
    return this.form.controls.passwordConfirm as UntypedFormControl;
  }

  get photoField(): UntypedFormControl{
    return this.form.controls.photo as UntypedFormControl;
  }

  get rolesField(): UntypedFormControl{
    return this.form.controls.roles as UntypedFormControl;
  }

  constructor(
    private roleService: RoleService,
    private userService: UserService,
    private snackBar: MatSnackBar,
    private router: Router
  ) {
    super();
  }

  ngOnInit(): void {
    this.roles.init().catch((e) => {
      console.log(e);
      this.snackBar.open('Something is wrong', null, {duration: 2000});
    });
    this.loadData();
    this.refreshData();
  }

  loadData(): any {

    this.updatePrivileges();
    if (!this.privilege.add) { return; }

    this.employees.init().catch((e) => {
      console.log(e);
      this.snackBar.open('Something is wrong', null, {duration: 2000});
    });

  }

  updatePrivileges(): any {
    this.privilege.add = LoggedUser.can(UsecaseList.ADD_USER);
    this.privilege.showAll = LoggedUser.can(UsecaseList.SHOW_ALL_USERS);
    this.privilege.showOne = LoggedUser.can(UsecaseList.SHOW_USER_DETAILS);
    this.privilege.delete = LoggedUser.can(UsecaseList.DELETE_USER);
    this.privilege.update = LoggedUser.can(UsecaseList.UPDATE_USER);
  }

  async submit(): Promise<void> {
    this.photoField.updateValueAndValidity();
    this.photoField.markAsTouched();
    if (this.form.invalid) { return; }

    const user: User = new User();
    user.password = this.passwordField.value;
    user.roleList = this.rolesField.value;

    user.employee = this.employeeField.value;

    const photoIds = this.photoField.value;
    if (photoIds && photoIds.length > 0){
      user.photo = photoIds[0];
    }else{
      user.photo = null;
    }

    try{
      const resourceLink: ResourceLink = await this.userService.add(user);
      await this.router.navigateByUrl('/users/' + resourceLink.id);
    }catch (e) {
      switch (e.status) {
        case 401: break;
        case 403: this.snackBar.open(e.error.message, null, {duration: 2000}); break;
        case 400:
          const msg = JSON.parse(e.error.message);
          if (msg.employee || msg.password){
            if (msg.employee) { this.employeeField.setErrors({server: msg.employee}); }
            if (msg.password) { this.passwordField.setErrors({server: msg.password}); }
            break;
          }
          this.snackBar.open('Validation Error', null, {duration: 2000});
          break;
        default:
          this.snackBar.open('Something is wrong', null, {duration: 2000});
      }
    }

  }

  generatePassword(): void{
    const password = PasswordGenerator.generate();
    this.passwordField.setValue(password);
    this.passwordConfirmField.setValue(password);
    this.passwordHide = false;
    this.passwordConfirmHide = false;
  }
}
