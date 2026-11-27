import sys
from pathlib import Path

# Dodajemy katalog backendu do ścieżki importów przy uruchomieniu pytest z katalogu głównego.
sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
