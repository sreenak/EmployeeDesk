import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { Users } from "lucide-react";
import { avatarColour, BarList, initials, StatCard } from "@/components/ui/data";

vi.mock("next/link", () => ({ default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => <a href={href} {...rest}>{children}</a> }));

describe("initials", () => {
  it("uses first and last name", () => {
    expect(initials("Asha Rao")).toBe("AR");
    expect(initials("Mary Ann van der Berg")).toBe("MB");
    expect(initials("Prince")).toBe("P");
  });
});

describe("avatarColour", () => {
  it("is stable for the same person", () => {
    expect(avatarColour("Asha Rao")).toBe(avatarColour("Asha Rao"));
  });
});

describe("StatCard", () => {
  it("links to the detail when given an href", () => {
    render(<StatCard icon={Users} label="Needs pay review" value="360" hint="196 below" href="/pay-review" />);
    const link = screen.getByRole("link");
    expect(link).toHaveAttribute("href", "/pay-review");
    expect(link).toHaveTextContent("Needs pay review360196 below");
  });
});

describe("BarList", () => {
  it("scales bars to the largest value", () => {
    const { container } = render(
      <BarList items={[{ key: "a", label: "India", value: 50 }, { key: "b", label: "Japan", value: 25 }]} />,
    );
    const widths = [...container.querySelectorAll<HTMLElement>("li span[style]")].map((el) => el.style.width);
    expect(widths).toEqual(["100%", "50%"]);
  });
});
