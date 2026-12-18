import os
from datetime import datetime, timezone

from sqlalchemy import URL, ForeignKey, String, create_engine
from sqlalchemy.dialects.mysql import DATETIME, MEDIUMTEXT
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column


def mysql_engine():
    url = URL.create(
        "mysql+pymysql", username=os.getenv("MYSQL_USER", "snehgpt"),
        password=os.environ["MYSQL_PASSWORD"], host=os.getenv("MYSQL_HOST", "127.0.0.1"),
        port=int(os.getenv("MYSQL_PORT", "3306")), database=os.getenv("MYSQL_DATABASE", "snehgpt"),
        query={"charset": "utf8mb4"},
    )
    return create_engine(
        url, pool_pre_ping=True, pool_recycle=1800, pool_timeout=5,
        connect_args={"connect_timeout": 5, "read_timeout": 15, "write_timeout": 15},
    )


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


class Base(DeclarativeBase):
    pass


class Thread(Base):
    __tablename__ = "threads"
    __table_args__ = {"mysql_engine": "InnoDB", "mysql_charset": "utf8mb4"}

    id: Mapped[str] = mapped_column(String(36, collation="utf8mb4_bin"), primary_key=True)
    title: Mapped[str] = mapped_column(String(255))
    created: Mapped[datetime] = mapped_column(DATETIME(fsp=6), default=utc_now)
    updated: Mapped[datetime] = mapped_column(DATETIME(fsp=6), index=True)


class Message(Base):
    __tablename__ = "messages"
    __table_args__ = {"mysql_engine": "InnoDB", "mysql_charset": "utf8mb4"}

    id: Mapped[int] = mapped_column(primary_key=True)
    thread_id: Mapped[str] = mapped_column(
        String(36, collation="utf8mb4_bin"), ForeignKey("threads.id", ondelete="CASCADE"), index=True
    )
    role: Mapped[str] = mapped_column(String(12))
    content: Mapped[str] = mapped_column(MEDIUMTEXT)
    timestamp: Mapped[datetime] = mapped_column(DATETIME(fsp=6), default=utc_now)
