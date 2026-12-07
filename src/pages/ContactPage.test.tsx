import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { store } from '../core/store/store';
import { getProfile } from '../data/core/profile';
import { getMessages } from '../data/i18n';
import { ContactPage } from './ContactPage';

const renderPage = () =>
  render(
    <Provider store={store}>
      <MemoryRouter>
        <ContactPage />
      </MemoryRouter>
    </Provider>,
  );

describe('ContactPage', () => {
  const email = getProfile('en').email;
  const t = getMessages('en');

  it('shows the direct email and no message form', () => {
    renderPage();
    expect(screen.getByText(email)).toBeInTheDocument();
    expect(document.querySelector('form')).toBeNull();
    expect(screen.queryByRole('textbox')).toBeNull();
  });

  it('offers the default mail app and no Gmail link', () => {
    renderPage();
    const mailApp = screen.getByRole('link', { name: new RegExp(t.contact.emailApp) });
    expect(mailApp).toHaveAttribute('href', `mailto:${email}`);
    expect(screen.queryByRole('link', { name: /Gmail/ })).toBeNull();
  });

  it('has a copy-email button', () => {
    renderPage();
    expect(screen.getByRole('button', { name: new RegExp(t.contact.copyEmail) })).toBeInTheDocument();
  });
});
