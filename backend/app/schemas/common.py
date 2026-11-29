from typing import Literal

from pydantic import BaseModel, ConfigDict


class StrictSchema(BaseModel):
    """Base schema rejecting unknown fields to prevent mass-assignment."""

    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


UserRole = Literal["applicant", "reviewer", "admin"]
ResourceType = Literal["electricity", "diesel", "water", "materials"]
ProvenanceTag = Literal[
    "USER_PROVIDED",
    "EQUIPMENT_QUOTE",
    "BENCHMARK_CONTEXT",
    "PROJECTED",
]
AssessmentStatus = Literal["SUBMITTED", "NEEDS_INFO", "RECOMMENDED", "DECLINED"]
ReviewDecisionValue = Literal["NEEDS_INFO", "RECOMMENDED", "DECLINED"]

