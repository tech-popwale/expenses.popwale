import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { getUserDisplayProfile, UserBadge } from "@/components/app/UserBadge";

describe("UserBadge Google profile display", () => {
  it("reads full name, given/family name, and Google picture from user_metadata or identities", () => {
    const fromMeta = getUserDisplayProfile({
      email: "smith@example.com",
      user_metadata: {
        full_name: "Smith",
        avatar_url: "https://lh3.googleusercontent.com/a/photo",
      },
      identities: [],
    });
    expect(fromMeta).toEqual({
      name: "Smith",
      avatarUrl: "https://lh3.googleusercontent.com/a/photo",
      initial: "S",
    });

    const fromIdentity = getUserDisplayProfile({
      email: "smith@example.com",
      user_metadata: {},
      identities: [
        {
          id: "1",
          user_id: "u1",
          identity_id: "g1",
          provider: "google",
          identity_data: {
            given_name: "Smith",
            family_name: "Patel",
            picture: "https://lh3.googleusercontent.com/a/identity-photo",
          },
        },
      ],
    });
    expect(fromIdentity).toEqual({
      name: "Smith Patel",
      avatarUrl: "https://lh3.googleusercontent.com/a/identity-photo",
      initial: "S",
    });
  });

  it("renders Google profile image with no-referrer and falls back to initial on error", () => {
    render(
      <UserBadge
        user={{
          email: "smith@example.com",
          user_metadata: {
            full_name: "Smith",
            avatar_url: "https://lh3.googleusercontent.com/a/photo",
          },
          identities: [],
        }}
      />,
    );

    const img = screen.getByRole("img", { name: "Smith" });
    expect(img).toHaveAttribute("src", "https://lh3.googleusercontent.com/a/photo");
    expect(img).toHaveAttribute("referrerpolicy", "no-referrer");
    expect(screen.getByText("Smith")).toBeInTheDocument();

    fireEvent.error(img);
    expect(screen.queryByRole("img", { name: "Smith" })).not.toBeInTheDocument();
    expect(screen.getByText("S")).toBeInTheDocument();
  });
});
