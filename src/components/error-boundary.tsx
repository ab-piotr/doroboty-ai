import { Component, type ReactNode } from "react";
import { Button } from "@/components/ui/button";

function reloadAt(hash?: string) {
  if (hash) window.location.hash = hash;
  window.location.reload();
}

/** Replaces the blank page after an unexpected render error. Never shows or sends user text. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main className="prototype-section" role="alert">
        <h1>Coś poszło nie tak</h1>
        <p className="my-5">
          Nie udało się wyświetlić tej strony. Zmiany zapisane wcześniej w tej przeglądarce nie
          zostały usunięte. Jeśli błąd wraca, otwórz ustawienia danych: możesz tam wyeksportować
          scenariusz albo go zresetować.
        </p>
        <div className="flex flex-wrap gap-3">
          <Button onClick={() => reloadAt()}>Odśwież stronę</Button>
          <Button variant="outline" onClick={() => reloadAt("#/app/settings")}>
            Ustawienia danych
          </Button>
        </div>
      </main>
    );
  }
}
