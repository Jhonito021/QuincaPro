
import {
    ChevronLeft,
    ChevronRight,
    ChevronsLeft,
    ChevronsRight
} from 'lucide-react';

function getVisiblePages(currentPage, totalPages) {
    if (totalPages <= 7) {
        return Array.from(
            { length: totalPages },
            (_, index) => index + 1
        );
    }

    if (currentPage <= 4) {
        return [
            1, 2, 3, 4, 5,
            'end-ellipsis',
            totalPages
        ];
    }

    if (currentPage >= totalPages - 3) {
        return [
            1,
            'start-ellipsis',
            totalPages - 4,
            totalPages - 3,
            totalPages - 2,
            totalPages - 1,
            totalPages
        ];
    }

    return [
        1,
        'start-ellipsis',
        currentPage - 1,
        currentPage,
        currentPage + 1,
        'end-ellipsis',
        totalPages
    ];
}

export default function UserPagination({
    pagination = {},
    onPageChange,
    loading = false,
    disabled = false
}) {
    const total = Math.max(
        0,
        Number(pagination.total) || 0
    );

    const limit = Math.max(
        1,
        Number(pagination.limit) || 20
    );

    const totalPages = Math.max(
        1,
        Number(pagination.total_pages) || 1
    );

    const page = Math.min(
        totalPages,
        Math.max(
            1,
            Number(pagination.page) || 1
        )
    );

    const firstItem = total === 0
        ? 0
        : (page - 1) * limit + 1;

    const lastItem = Math.min(
        page * limit,
        total
    );

    const visiblePages = getVisiblePages(
        page,
        totalPages
    );

    const isDisabled =
        loading || disabled || !onPageChange;

    function goToPage(value) {
        if (
            isDisabled ||
            value < 1 ||
            value > totalPages ||
            value === page
        ) {
            return;
        }

        onPageChange(value);
    }

    return (
        <nav
            className="user-pagination"
            aria-label="Pagination des utilisateurs"
        >
            <div
                className="user-pagination-info"
                aria-live="polite"
            >
                {loading ? (
                    'Chargement...'
                ) : (
                    <>
                        Affichage de{' '}

                        <strong>{firstItem}</strong>

                        {' '}à{' '}

                        <strong>{lastItem}</strong>

                        {' '}sur{' '}

                        <strong>{total}</strong>

                        {' '}utilisateur{total > 1 ? 's' : ''}
                    </>
                )}
            </div>

            {totalPages > 1 && (
                <div className="user-pagination-buttons">
                    <button
                        type="button"
                        className="user-page-button"
                        title="Première page"
                        aria-label="Première page"
                        disabled={isDisabled || page === 1}
                        onClick={() => goToPage(1)}
                    >
                        <ChevronsLeft size={17} />
                    </button>

                    <button
                        type="button"
                        className="user-page-button"
                        title="Page précédente"
                        aria-label="Page précédente"
                        disabled={isDisabled || page === 1}
                        onClick={() => goToPage(page - 1)}
                    >
                        <ChevronLeft size={17} />
                    </button>

                    {visiblePages.map(item => {
                        if (typeof item === 'string') {
                            return (
                                <span
                                    key={item}
                                    className="user-page-ellipsis"
                                    aria-hidden="true"
                                >
                                    …
                                </span>
                            );
                        }

                        return (
                            <button
                                key={item}
                                type="button"
                                className={
                                    `user-page-button ${
                                        item === page
                                            ? 'current'
                                            : ''
                                    }`
                                }
                                aria-label={`Page ${item}`}
                                aria-current={
                                    item === page
                                        ? 'page'
                                        : undefined
                                }
                                disabled={
                                    isDisabled ||
                                    item === page
                                }
                                onClick={() => goToPage(item)}
                            >
                                {item}
                            </button>
                        );
                    })}

                    <button
                        type="button"
                        className="user-page-button"
                        title="Page suivante"
                        aria-label="Page suivante"
                        disabled={
                            isDisabled ||
                            page === totalPages
                        }
                        onClick={() => goToPage(page + 1)}
                    >
                        <ChevronRight size={17} />
                    </button>

                    <button
                        type="button"
                        className="user-page-button"
                        title="Dernière page"
                        aria-label="Dernière page"
                        disabled={
                            isDisabled ||
                            page === totalPages
                        }
                        onClick={() => goToPage(totalPages)}
                    >
                        <ChevronsRight size={17} />
                    </button>
                </div>
            )}
        </nav>
    );
}
