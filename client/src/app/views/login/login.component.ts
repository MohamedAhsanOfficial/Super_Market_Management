import { Component, OnInit } from '@angular/core';
import {UntypedFormControl, UntypedFormGroup, Validators} from '@angular/forms';
import {LoginRequest} from '../../shared/login-request';
import {AuthenticationService} from '../../shared/authentication.service';
import {TokenManager} from '../../shared/security/token-manager';
import {Router} from '@angular/router';
import {UserService} from '../../services/user.service';
import {ThemeManager} from '../../shared/views/theme-manager';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss']
})
export class LoginComponent implements OnInit {

  responseMsg: string;
  isDark = ThemeManager.isDark();

  form: UntypedFormGroup = new UntypedFormGroup({
    username: new UntypedFormControl('', [Validators.required]),
    password: new UntypedFormControl('', [Validators.required]),
    rememberMe: new UntypedFormControl(true),
  });

  get usernameField(): UntypedFormControl{
    return this.form.controls.username as UntypedFormControl;
  }

  get passwordField(): UntypedFormControl{
    return this.form.controls.password as UntypedFormControl;
  }

  get rememberMeField(): UntypedFormControl{
    return this.form.controls.rememberMe as UntypedFormControl;
  }

  constructor(
    private authenticationService: AuthenticationService,
    private userService: UserService,
    private router: Router
  ) {
    if (TokenManager.isContainsToken()){
      this.router.navigateByUrl('/');
    }
  }

  ngOnInit(): void {}

  async submit(): Promise<void>{
    if (this.form.invalid) { return; }

    const loginRequest = new LoginRequest();
    loginRequest.username = this.usernameField.value.trim();
    loginRequest.password = this.passwordField.value.trim();
    loginRequest.rememberMe = this.rememberMeField.value;

    try{
      const clientToken = await this.authenticationService.getToken(loginRequest);
      this.responseMsg = null;

      TokenManager.setToken(clientToken);
      await this.router.navigateByUrl('/');
    }catch (e) {
      this.passwordField.setValue('');
      switch (e.status) {
        case 401: this.responseMsg = 'Invalid credentials. Please try again'; break;
        case 423: this.responseMsg = e.error.message; break;
        default: this.responseMsg = 'Something is wrong';
      }
    }
  }

}
