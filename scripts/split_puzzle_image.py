import argparse
from pathlib import Path
import re
from tempfile import TemporaryDirectory

from PIL import Image, ImageOps


def split_image(source: Path, grid_size: int, output_dir: Path) -> None:
    """Zapisuje fragmenty WebP w kolejności pól, od lewej do prawej i od góry do dołu."""
    with Image.open(source) as original:
        image = ImageOps.exif_transpose(original)
        width, height = image.size
        if width != height:
            raise ValueError(f"Obraz musi być kwadratowy. Podano {width} × {height} px.")
        if width % grid_size:
            raise ValueError(
                f"Bok obrazu ({width} px) musi dzielić się przez rozmiar siatki ({grid_size})."
            )

        mode = "RGBA" if "A" in image.getbands() or "transparency" in image.info else "RGB"
        image = image.convert(mode)
        piece_size = width // grid_size
        output_dir.parent.mkdir(parents=True, exist_ok=True)
        # Najpierw zapisujemy komplet fragmentów, żeby błąd przetwarzania nie nadpisał istniejących puzzli.
        with TemporaryDirectory(dir=output_dir.parent) as staging_dir:
            staged_pieces = []
            for piece_id in range(grid_size ** 2):
                row, column = divmod(piece_id, grid_size)
                left, top = column * piece_size, row * piece_size
                piece = image.crop((left, top, left + piece_size, top + piece_size))
                path = Path(staging_dir) / f"piece-{piece_id}.webp"
                piece.save(path, quality=82, method=6)
                staged_pieces.append(path)

            output_dir.mkdir(exist_ok=True)
            for path in staged_pieces:
                path.replace(output_dir / path.name)


def main() -> None:
    parser = argparse.ArgumentParser(description="Podziel ilustrację na puzzle dla planszy PuzzleQuiz.")
    parser.add_argument("source", type=Path, help="ścieżka do kwadratowej ilustracji")
    parser.add_argument("board_id", help="identyfikator planszy, np. solar-system")
    parser.add_argument("grid_size", type=int, help="liczba pól na każdym boku siatki")
    args = parser.parse_args()

    if not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", args.board_id):
        parser.error("Identyfikator planszy może zawierać małe litery ASCII, cyfry i łączniki.")
    if args.grid_size < 1:
        parser.error("Rozmiar siatki musi być dodatnią liczbą całkowitą.")

    output_dir = Path(__file__).resolve().parents[1] / "client" / "assets" / "puzzles" / args.board_id
    try:
        split_image(args.source, args.grid_size, output_dir)
    except (OSError, ValueError, Image.DecompressionBombError) as error:
        parser.error(str(error))

    print(f"Zapisano {args.grid_size ** 2} fragmentów w {output_dir}")


if __name__ == "__main__":
    main()
