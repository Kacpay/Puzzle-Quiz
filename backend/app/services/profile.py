from app.models import User
from app.schemas.profile import ProfileResponse


def read_profile(user: User) -> ProfileResponse:
    return ProfileResponse(
        id=user.id,
        email=user.email,
        display_name=user.display_name,
        created_at=user.created_at,
        completed_boards_count=len(user.completed_boards),
        total_points=sum(entry.points for entry in user.points_entries),
    )
