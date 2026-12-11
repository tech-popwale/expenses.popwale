import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TwinOrbit } from "@/components/ui/twin-orbit";
import { FullscreenLoaderProvider, useFullscreenLoader } from "@/components/app/FullscreenLoader";

function TriggerProbe() {
  const { triggerForRoute } = useFullscreenLoader();
  return (
    <div>
      <button type="button" onClick={() => triggerForRoute("/projects/new")}>
        Go Create
      </button>
      <button type="button" onClick={() => triggerForRoute("/users")}>
        Go Users
      </button>
      <button type="button" onClick={() => triggerForRoute("/dashboard")}>
        Go Dashboard
      </button>
    </div>
  );
}

describe("TwinOrbit fullscreen loading integration", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("renders TwinOrbit in brand green (text-primary)", () => {
    render(<TwinOrbit className="size-8" />);
    const loader = screen.getByRole("status");
    expect(loader).toHaveClass("text-primary");
    expect(loader).toHaveTextContent("Loading");
  });

  it("shows fullscreen TwinOrbit overlay across page transitions including back to dashboard", () => {
    vi.useFakeTimers();

    const { rerender } = render(
      <FullscreenLoaderProvider isRouting={false} pendingPathname="/dashboard" currentPathname="/dashboard">
        <TriggerProbe />
      </FullscreenLoaderProvider>,
    );

    expect(screen.queryByTestId("fullscreen-twin-orbit")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go Create" }));
    expect(screen.getByTestId("fullscreen-twin-orbit")).toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveClass("text-primary");

    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(screen.queryByTestId("fullscreen-twin-orbit")).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("button", { name: "Go Users" }));
    expect(screen.getByTestId("fullscreen-twin-orbit")).toBeInTheDocument();

    act(() => {
      vi.advanceTimersByTime(400);
    });

    rerender(
      <FullscreenLoaderProvider isRouting={false} pendingPathname="/projects/123/edit" currentPathname="/projects/123/edit">
        <TriggerProbe />
      </FullscreenLoaderProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Go Dashboard" }));
    expect(screen.getByTestId("fullscreen-twin-orbit")).toBeInTheDocument();
  });
});
