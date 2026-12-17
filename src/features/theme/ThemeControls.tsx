import { useEffect, useId, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  THEME_DEFINITIONS,
  type BrandThemeId,
  type ColorScheme,
  type ThemeState,
} from '@domain/models/theme';
import { IconMoon, IconSun } from '@design-system/icons/Icons';
import { getThemeFacade } from './create-theme-facade';

export function ThemeControls() {
  const [state, setState] = useState<ThemeState | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const [menuBox, setMenuBox] = useState({ top: 0, right: 8 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  useEffect(() => {
    const facade = getThemeFacade();
    const current = facade.read();
    facade.apply(current);
    setState(current);
  }, []);

  useEffect(() => {
    if (!open) return;
    const place = () => {
      const rect = buttonRef.current?.getBoundingClientRect();
      if (!rect) return;
      setMenuBox({
        top: rect.bottom + 8,
        right: Math.max(8, window.innerWidth - rect.right),
      });
    };
    place();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false);
        buttonRef.current?.focus();
      }
      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setActive((index) => (index + 1) % THEME_DEFINITIONS.length);
      }
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setActive((index) => (index - 1 + THEME_DEFINITIONS.length) % THEME_DEFINITIONS.length);
      }
      if (event.key === 'Home') {
        event.preventDefault();
        setActive(0);
      }
      if (event.key === 'End') {
        event.preventDefault();
        setActive(THEME_DEFINITIONS.length - 1);
      }
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        const theme = THEME_DEFINITIONS[active];
        if (!theme) return;
        setState(getThemeFacade().setBrand(theme.id));
        setOpen(false);
        buttonRef.current?.focus();
      }
    };
    const onPointer = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (menuRef.current?.contains(target) || buttonRef.current?.contains(target)) return;
      setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('resize', place);
    window.addEventListener('mousedown', onPointer);
    menuRef.current?.querySelectorAll<HTMLButtonElement>('[role="menuitemradio"]')[active]?.focus();
    return () => {
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('resize', place);
      window.removeEventListener('mousedown', onPointer);
    };
  }, [open, active]);

  if (!state) {
    return (
      <div className="cluster" aria-hidden="true">
        <span className="icon-btn" />
      </div>
    );
  }

  const facade = getThemeFacade();
  const setBrand = (brand: BrandThemeId) => {
    setState(facade.setBrand(brand));
    setOpen(false);
    buttonRef.current?.focus();
  };
  const toggleScheme = () => setState(facade.toggleColorScheme());
  const schemeLabel: Record<ColorScheme, string> = {
    light: 'Light theme, switch to dark',
    dark: 'Dark theme, switch to light',
  };
  const currentLabel = THEME_DEFINITIONS.find((theme) => theme.id === state.brand)?.label ?? 'Theme';

  return (
    <div className="cluster theme-menu" role="group" aria-label="Theme">
      <button
        ref={buttonRef}
        type="button"
        className="btn btn--ghost"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => {
          setActive(Math.max(0, THEME_DEFINITIONS.findIndex((theme) => theme.id === state.brand)));
          setOpen((value) => !value);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ArrowDown' || event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        {currentLabel}
      </button>
      <button
        type="button"
        className="icon-btn"
        onClick={toggleScheme}
        aria-label={schemeLabel[state.colorScheme]}
        title={schemeLabel[state.colorScheme]}
      >
        {state.colorScheme === 'light' ? <IconSun title="Light" /> : <IconMoon title="Dark" />}
      </button>
      {open
        ? createPortal(
            <div
              ref={menuRef}
              id={menuId}
              role="menu"
              aria-label="Brand theme"
              className="theme-menu__popover"
              style={{ top: menuBox.top, right: menuBox.right }}
            >
              {THEME_DEFINITIONS.map((theme, index) => (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={theme.id === state.brand}
                  tabIndex={index === active ? 0 : -1}
                  onClick={() => setBrand(theme.id)}
                  onMouseEnter={() => setActive(index)}
                >
                  {theme.label}
                </button>
              ))}
            </div>,
            document.body,
          )
        : null}
    </div>
  );
}
